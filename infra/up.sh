#!/usr/bin/env bash
# Cria ou atualiza toda a infraestrutura do PYRE na AWS (idempotente).
# Recursos: segredos, SGs, RDS pyre-db, bucket de artefatos, papel IAM, Elastic IP e EC2 PyreApi.
# Depois rode infra/deploy-api.sh para publicar o código.
source "$(dirname "$0")/lib.sh"
HERE="$(cd "$(dirname "$0")" && pwd)"

check_identity
VPC="$(default_vpc)"
log "VPC padrão: $VPC"

# ---------------------------------------------------------------- segredos
ensure_secrets() {
  mkdir -p "$LOCAL_SECRETS_DIR"; chmod 700 "$LOCAL_SECRETS_DIR"
  if aws secretsmanager describe-secret --secret-id "$SECRET_NAME" >/dev/null 2>&1; then
    if [[ ! -f "$LOCAL_SECRETS_FILE" ]]; then
      log "Segredo $SECRET_NAME existe; baixando cópia local"
      umask 077
      aws secretsmanager get-secret-value --secret-id "$SECRET_NAME" --query SecretString --output text \
        | node -e 'const o=JSON.parse(require("fs").readFileSync(0,"utf8"));for(const[k,v]of Object.entries(o))console.log(`${k}=${v}`)' \
        > "$LOCAL_SECRETS_FILE"
    fi
    log "Segredo $SECRET_NAME já existe (valores não exibidos)"
    return
  fi
  if [[ ! -f "$LOCAL_SECRETS_FILE" ]]; then
    log "Gerando segredos novos em $LOCAL_SECRETS_FILE"
    umask 077
    node -e '
      const c=require("crypto");
      const r=(n)=>c.randomBytes(n).toString("hex");
      const {publicKey,privateKey}=c.generateKeyPairSync("ec",{namedCurve:"P-256"});
      const pj=publicKey.export({format:"jwk"}), sj=privateKey.export({format:"jwk"});
      const pub=Buffer.concat([Buffer.from([4]),Buffer.from(pj.x,"base64url"),Buffer.from(pj.y,"base64url")]).toString("base64url");
      console.log("DB_ADMIN_PASSWORD="+r(24));
      console.log("DB_APP_PASSWORD="+r(24));
      console.log("JWT_SECRET="+r(48));
      console.log("VAPID_PUBLIC_KEY="+pub);
      console.log("VAPID_PRIVATE_KEY="+sj.d);
      console.log("VAPID_SUBJECT=https://pyre-app-pied.vercel.app");
      console.log("MEAL_VISION_API_KEY=");
    ' > "$LOCAL_SECRETS_FILE"
  fi
  chmod 600 "$LOCAL_SECRETS_FILE"
  local tmp; tmp="$(mktemp)"; chmod 600 "$tmp"
  node -e '
    const fs=require("fs");const o={};
    for(const l of fs.readFileSync(process.argv[1],"utf8").split("\n")){const i=l.indexOf("=");if(i>0)o[l.slice(0,i)]=l.slice(i+1)}
    process.stdout.write(JSON.stringify(o));' "$LOCAL_SECRETS_FILE" > "$tmp"
  aws secretsmanager create-secret --name "$SECRET_NAME" \
    --description "PYRE API: senhas do banco, JWT e VAPID" \
    --secret-string "file://$tmp" \
    --tags Key=Name,Value=PyreApiSecret Key=Project,Value=Pyre >/dev/null
  rm -f "$tmp"
  log "Segredo $SECRET_NAME criado no Secrets Manager"
}
ensure_secrets
# shellcheck disable=SC1090
set -a; source "$LOCAL_SECRETS_FILE"; set +a

# ---------------------------------------------------------------- security groups
ensure_sg() { # ensure_sg <Name> <descrição>
  local id; id="$(sg_id "$1" "$VPC")"
  if [[ "$id" == "None" || -z "$id" ]]; then
    id="$(aws ec2 create-security-group --group-name "$1" --description "$2" --vpc-id "$VPC" \
      --tag-specifications "$(tags_spec security-group "$1")" --query GroupId --output text)"
    log "SG $1 criado: $id"
  fi
  echo "$id"
}
API_SG="$(ensure_sg PyreApiSg 'PYRE API: HTTP/HTTPS publico, sem SSH')"
DB_SG="$(ensure_sg PyreDbSg 'PYRE DB: Postgres somente a partir do PyreApiSg')"
save_state API_SG "$API_SG"; save_state DB_SG "$DB_SG"

add_ingress() { # ignora regra duplicada
  aws ec2 authorize-security-group-ingress "$@" >/dev/null 2>&1 || true
}
for p in 80 443; do
  add_ingress --group-id "$API_SG" --ip-permissions \
    "IpProtocol=tcp,FromPort=$p,ToPort=$p,IpRanges=[{CidrIp=0.0.0.0/0,Description=publico}],Ipv6Ranges=[{CidrIpv6=::/0,Description=publico}]"
done
add_ingress --group-id "$DB_SG" --ip-permissions \
  "IpProtocol=tcp,FromPort=5432,ToPort=5432,UserIdGroupPairs=[{GroupId=$API_SG,Description=PyreApiSg}]"

# ---------------------------------------------------------------- RDS
if ! aws rds describe-db-subnet-groups --db-subnet-group-name "$DB_SUBNET_GROUP" >/dev/null 2>&1; then
  SUBNETS="$(aws ec2 describe-subnets --filters Name=vpc-id,Values="$VPC" Name=default-for-az,Values=true \
    --query 'Subnets[].SubnetId' --output text)"
  # shellcheck disable=SC2086
  aws rds create-db-subnet-group --db-subnet-group-name "$DB_SUBNET_GROUP" \
    --db-subnet-group-description "PYRE DB (VPC padrao)" --subnet-ids $SUBNETS \
    --tags Key=Name,Value=PyreDbSubnets Key=Project,Value=Pyre >/dev/null
  log "DB subnet group criado"
fi

if ! aws rds describe-db-instances --db-instance-identifier "$DB_ID" >/dev/null 2>&1; then
  log "Criando RDS $DB_ID (leva ~10 min)"
  tmp="$(mktemp)"; chmod 600 "$tmp"
  DB_SG="$DB_SG" node -e '
    const e=process.env;
    process.stdout.write(JSON.stringify({
      DBInstanceIdentifier:"'"$DB_ID"'", DBName:"'"$DB_NAME"'", Engine:"postgres", EngineVersion:"'"$DB_ENGINE_VERSION"'",
      DBInstanceClass:"'"$DB_CLASS"'", AllocatedStorage:20, StorageType:"gp3", StorageEncrypted:true,
      MasterUsername:"'"$DB_ADMIN_USER"'", MasterUserPassword:(e.DB_ADMIN_PASSWORD||process.exit(3)),
      VpcSecurityGroupIds:[e.DB_SG], DBSubnetGroupName:"'"$DB_SUBNET_GROUP"'",
      MultiAZ:false, PubliclyAccessible:false, BackupRetentionPeriod:7, DeletionProtection:true,
      AutoMinorVersionUpgrade:true, CopyTagsToSnapshot:true, EnablePerformanceInsights:false,
      PreferredBackupWindow:"06:00-06:30", PreferredMaintenanceWindow:"sun:06:45-sun:07:30",
      Tags:[{Key:"Name",Value:"PyreDb"},{Key:"Project",Value:"Pyre"}]
    }))' > "$tmp"
  aws rds create-db-instance --cli-input-json "file://$tmp" --query 'DBInstance.DBInstanceArn' --output text
  rm -f "$tmp"
else
  log "RDS $DB_ID já existe ($(aws rds describe-db-instances --db-instance-identifier "$DB_ID" --query 'DBInstances[0].DBInstanceStatus' --output text))"
fi

# ---------------------------------------------------------------- bucket de artefatos
if ! aws s3api head-bucket --bucket "$ARTIFACT_BUCKET" >/dev/null 2>&1; then
  aws s3api create-bucket --bucket "$ARTIFACT_BUCKET" \
    --create-bucket-configuration LocationConstraint="$AWS_REGION" >/dev/null
  log "Bucket $ARTIFACT_BUCKET criado"
fi
aws s3api put-public-access-block --bucket "$ARTIFACT_BUCKET" --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api put-bucket-encryption --bucket "$ARTIFACT_BUCKET" --server-side-encryption-configuration \
  '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
aws s3api put-bucket-tagging --bucket "$ARTIFACT_BUCKET" \
  --tagging 'TagSet=[{Key=Name,Value=PyreArtifacts},{Key=Project,Value=Pyre}]'
aws s3api put-bucket-lifecycle-configuration --bucket "$ARTIFACT_BUCKET" --lifecycle-configuration \
  '{"Rules":[{"ID":"expira-releases","Status":"Enabled","Filter":{"Prefix":"releases/"},"Expiration":{"Days":60}}]}'

# ---------------------------------------------------------------- IAM (papel da EC2)
if ! aws iam get-role --role-name "$API_ROLE" >/dev/null 2>&1; then
  aws iam create-role --role-name "$API_ROLE" \
    --description "PYRE API EC2: SSM, leitura do segredo pyre/api e dos artefatos" \
    --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole"}]}' \
    --tags Key=Name,Value=PyreApiRole Key=Project,Value=Pyre >/dev/null
  log "Papel $API_ROLE criado"
fi
aws iam attach-role-policy --role-name "$API_ROLE" --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
SECRET_ARN="$(aws secretsmanager describe-secret --secret-id "$SECRET_NAME" --query ARN --output text)"
aws iam put-role-policy --role-name "$API_ROLE" --policy-name PyreApiAccess --policy-document "$(cat <<JSON
{"Version":"2012-10-17","Statement":[
 {"Effect":"Allow","Action":"secretsmanager:GetSecretValue","Resource":"$SECRET_ARN"},
 {"Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::$ARTIFACT_BUCKET/releases/*"}
]}
JSON
)"
if ! aws iam get-instance-profile --instance-profile-name "$API_PROFILE" >/dev/null 2>&1; then
  aws iam create-instance-profile --instance-profile-name "$API_PROFILE" \
    --tags Key=Name,Value=PyreApiProfile Key=Project,Value=Pyre >/dev/null
  aws iam add-role-to-instance-profile --instance-profile-name "$API_PROFILE" --role-name "$API_ROLE"
  log "Instance profile $API_PROFILE criado; aguardando propagação do IAM"
  sleep 15
fi

# ---------------------------------------------------------------- Elastic IP
read -r EIP_ALLOC EIP_IP < <(api_eip)
if [[ "$EIP_ALLOC" == "None" || -z "$EIP_ALLOC" ]]; then
  EIP_ALLOC="$(aws ec2 allocate-address --domain vpc \
    --tag-specifications "$(tags_spec elastic-ip PyreApiIp)" --query AllocationId --output text)"
  read -r EIP_ALLOC EIP_IP < <(api_eip)
  log "Elastic IP alocado: $EIP_IP"
fi
HOST="${EIP_IP//./-}.sslip.io"
save_state EIP_ALLOC "$EIP_ALLOC"; save_state API_HOST "$HOST"

# ---------------------------------------------------------------- EC2
INSTANCE_ID="$(api_instance_id)"
if [[ "$INSTANCE_ID" == "None" || -z "$INSTANCE_ID" ]]; then
  AMI="$(aws ssm get-parameter --name /aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64 \
    --query Parameter.Value --output text)"
  UD="$(mktemp)"
  sed -e "s|__HOST__|$HOST|g" -e "s|__NODE_VERSION__|$NODE_VERSION|g" -e "s|__NODE_SHA256__|$NODE_SHA256|g" \
      -e "s|__CADDY_VERSION__|$CADDY_VERSION|g" -e "s|__CADDY_SHA512__|$CADDY_SHA512|g" \
      "$HERE/user-data.sh" > "$UD"
  SUBNET="$(aws ec2 describe-subnets --filters Name=vpc-id,Values="$VPC" Name=default-for-az,Values=true \
    --query 'Subnets[0].SubnetId' --output text)"
  INSTANCE_ID="$(aws ec2 run-instances --image-id "$AMI" --instance-type "$API_INSTANCE_TYPE" \
    --subnet-id "$SUBNET" --security-group-ids "$API_SG" \
    --iam-instance-profile Name="$API_PROFILE" \
    --metadata-options HttpTokens=required,HttpEndpoint=enabled,HttpPutResponseHopLimit=1 \
    --block-device-mappings 'DeviceName=/dev/xvda,Ebs={VolumeSize=10,VolumeType=gp3,Encrypted=true,DeleteOnTermination=true}' \
    --credit-specification CpuCredits=standard \
    --user-data "file://$UD" \
    --tag-specifications "$(tags_spec instance PyreApi)" "$(tags_spec volume PyreApiDisk)" \
    --query 'Instances[0].InstanceId' --output text)"
  rm -f "$UD"
  log "EC2 PyreApi criada: $INSTANCE_ID"
  aws ec2 wait instance-running --instance-ids "$INSTANCE_ID"
fi
save_state INSTANCE_ID "$INSTANCE_ID"
CUR_ASSOC="$(aws ec2 describe-addresses --allocation-ids "$EIP_ALLOC" --query 'Addresses[0].InstanceId' --output text)"
if [[ "$CUR_ASSOC" != "$INSTANCE_ID" ]]; then
  aws ec2 associate-address --allocation-id "$EIP_ALLOC" --instance-id "$INSTANCE_ID" >/dev/null
  log "Elastic IP associado à PyreApi"
fi

log "Aguardando RDS ficar disponível"
aws rds wait db-instance-available --db-instance-identifier "$DB_ID"
DB_HOST="$(aws rds describe-db-instances --db-instance-identifier "$DB_ID" --query 'DBInstances[0].Endpoint.Address' --output text)"
save_state DB_HOST "$DB_HOST"
save_state SECRET_ARN "$SECRET_ARN"

log "Pronto. API: https://$HOST  |  DB: $DB_HOST  |  EC2: $INSTANCE_ID"
echo "Próximo passo: infra/deploy-api.sh"
