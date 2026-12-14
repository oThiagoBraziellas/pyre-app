#!/usr/bin/env bash
# DESTRÓI toda a infraestrutura do PYRE (EC2, Elastic IP, RDS, SGs, bucket, papel IAM, segredo).
# Por padrão o RDS deixa um snapshot final (pyre-db-final-<data>). SKIP_FINAL_SNAPSHOT=1 apaga sem snapshot.
# Só toca recursos com nome/etiqueta do PYRE.
source "$(dirname "$0")/lib.sh"
check_identity
VPC="$(default_vpc)"

echo "Isto apaga a API e o BANCO do PYRE na conta $EXPECTED_ACCOUNT ($AWS_REGION)."
read -r -p "Digite CONFIRMO para continuar: " ans
[[ "$ans" == "CONFIRMO" ]] || { echo "Cancelado."; exit 1; }

INST="$(api_instance_id)"
if [[ "$INST" != "None" && -n "$INST" ]]; then
  [[ "$(aws ec2 describe-instances --instance-ids "$INST" --query 'Reservations[0].Instances[0].Tags[?Key==`Project`].Value' --output text)" == "Pyre" ]] \
    || { echo "Instância $INST sem Project=Pyre; abortando."; exit 1; }
  log "Encerrando EC2 $INST"
  aws ec2 terminate-instances --instance-ids "$INST" >/dev/null
  aws ec2 wait instance-terminated --instance-ids "$INST"
fi

read -r EIP_ALLOC _ < <(api_eip)
if [[ "$EIP_ALLOC" != "None" && -n "$EIP_ALLOC" ]]; then
  log "Liberando Elastic IP $EIP_ALLOC"
  aws ec2 release-address --allocation-id "$EIP_ALLOC"
fi

if aws rds describe-db-instances --db-instance-identifier "$DB_ID" >/dev/null 2>&1; then
  log "Desligando proteção contra exclusão e apagando RDS $DB_ID"
  aws rds modify-db-instance --db-instance-identifier "$DB_ID" --no-deletion-protection --apply-immediately >/dev/null
  sleep 10
  if [[ "${SKIP_FINAL_SNAPSHOT:-0}" == "1" ]]; then
    aws rds delete-db-instance --db-instance-identifier "$DB_ID" --skip-final-snapshot --delete-automated-backups >/dev/null
  else
    SNAP="pyre-db-final-$(date -u +%Y%m%d%H%M)"
    aws rds delete-db-instance --db-instance-identifier "$DB_ID" --final-db-snapshot-identifier "$SNAP" >/dev/null
    echo "Snapshot final: $SNAP (apague manualmente quando não precisar mais)"
  fi
  aws rds wait db-instance-deleted --db-instance-identifier "$DB_ID"
fi
aws rds delete-db-subnet-group --db-subnet-group-name "$DB_SUBNET_GROUP" 2>/dev/null || true

for name in PyreDbSg PyreApiSg; do
  id="$(sg_id "$name" "$VPC")"
  if [[ "$id" != "None" && -n "$id" ]]; then
    log "Apagando SG $name ($id)"
    for _ in $(seq 1 20); do aws ec2 delete-security-group --group-id "$id" 2>/dev/null && break; sleep 15; done
  fi
done

if aws s3api head-bucket --bucket "$ARTIFACT_BUCKET" >/dev/null 2>&1; then
  log "Apagando bucket $ARTIFACT_BUCKET"
  aws s3 rm "s3://$ARTIFACT_BUCKET" --recursive --only-show-errors
  aws s3api delete-bucket --bucket "$ARTIFACT_BUCKET"
fi

if aws iam get-instance-profile --instance-profile-name "$API_PROFILE" >/dev/null 2>&1; then
  aws iam remove-role-from-instance-profile --instance-profile-name "$API_PROFILE" --role-name "$API_ROLE" 2>/dev/null || true
  aws iam delete-instance-profile --instance-profile-name "$API_PROFILE"
fi
if aws iam get-role --role-name "$API_ROLE" >/dev/null 2>&1; then
  log "Apagando papel IAM $API_ROLE"
  aws iam detach-role-policy --role-name "$API_ROLE" --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore 2>/dev/null || true
  aws iam delete-role-policy --role-name "$API_ROLE" --policy-name PyreApiAccess 2>/dev/null || true
  aws iam delete-role --role-name "$API_ROLE"
fi

if aws secretsmanager describe-secret --secret-id "$SECRET_NAME" >/dev/null 2>&1; then
  log "Agendando exclusão do segredo $SECRET_NAME (7 dias para recuperar)"
  aws secretsmanager delete-secret --secret-id "$SECRET_NAME" --recovery-window-in-days 7 >/dev/null
fi

log "PYRE destruído. Cópia local dos segredos continua em $LOCAL_SECRETS_DIR (apague se quiser)."
