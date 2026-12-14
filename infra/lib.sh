# Funções e constantes comuns dos scripts de infraestrutura do PYRE.
# Uso: source "$(dirname "$0")/lib.sh"
set -euo pipefail

export AWS_PROFILE="${AWS_PROFILE:-bmai}"
export AWS_REGION="${AWS_REGION:-sa-east-1}"
export AWS_DEFAULT_REGION="$AWS_REGION"
export AWS_PAGER=""

EXPECTED_ACCOUNT="899810483921"
PROJECT_TAG="Pyre"

DB_ID="pyre-db"
DB_NAME="pyre"
DB_ADMIN_USER="pyreadmin"
DB_APP_USER="pyre_app"
DB_SUBNET_GROUP="pyre-db-subnets"
DB_CLASS="db.t4g.micro"
DB_ENGINE_VERSION="17.12"

API_INSTANCE_TYPE="t4g.micro"
API_ROLE="PyreApiRole"
API_PROFILE="PyreApiProfile"
SECRET_NAME="pyre/api"
ARTIFACT_BUCKET="pyre-artifacts-${EXPECTED_ACCOUNT}"

NODE_VERSION="24.24.0"
NODE_SHA256="1d72b6c0f94bed300f455af7a57c373b1b899cf6768c51176b336a200db5de31"
CADDY_VERSION="2.11.9"
CADDY_SHA512="9e5e76d7888542924de2c25353ae87c5f77e2a22c5b1198633cae13688922282e05383d142599205c88d8d80eee5e967d291214d7abce4835329a191b20dd6e0"

LOCAL_SECRETS_DIR="$HOME/.config/pyre"
LOCAL_SECRETS_FILE="$LOCAL_SECRETS_DIR/api.env"
STATE_FILE="$LOCAL_SECRETS_DIR/state.env"   # IDs dos recursos (sem segredos)

log() { printf '\n==> %s\n' "$*" >&2; }

tags_spec() { # tags_spec <resource-type> <Name>
  printf 'ResourceType=%s,Tags=[{Key=Name,Value=%s},{Key=Project,Value=%s}]' "$1" "$2" "$PROJECT_TAG"
}

check_identity() {
  local acct
  acct="$(aws sts get-caller-identity --query Account --output text)"
  if [[ "$acct" != "$EXPECTED_ACCOUNT" ]]; then
    echo "Conta AWS inesperada: $acct (esperado $EXPECTED_ACCOUNT). Abortando." >&2
    exit 1
  fi
  aws sts get-caller-identity --query Arn --output text >&2
}

default_vpc() {
  aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text
}

sg_id() { # sg_id <group-name> <vpc>
  aws ec2 describe-security-groups --filters "Name=group-name,Values=$1" "Name=vpc-id,Values=$2" \
    --query 'SecurityGroups[0].GroupId' --output text
}

save_state() { # save_state KEY VALUE
  mkdir -p "$LOCAL_SECRETS_DIR"; chmod 700 "$LOCAL_SECRETS_DIR"
  touch "$STATE_FILE"; chmod 600 "$STATE_FILE"
  grep -v "^$1=" "$STATE_FILE" > "$STATE_FILE.tmp" || true
  echo "$1=$2" >> "$STATE_FILE.tmp"
  mv "$STATE_FILE.tmp" "$STATE_FILE"; chmod 600 "$STATE_FILE"
}

api_instance_id() {
  aws ec2 describe-instances \
    --filters Name=tag:Name,Values=PyreApi Name=tag:Project,Values=Pyre \
              Name=instance-state-name,Values=pending,running,stopping,stopped \
    --query 'Reservations[0].Instances[0].InstanceId' --output text
}

api_eip() {
  aws ec2 describe-addresses --filters Name=tag:Name,Values=PyreApiIp \
    --query 'Addresses[0].[AllocationId,PublicIp]' --output text
}

api_host() { # hostname público derivado do Elastic IP
  local ip; ip="$(api_eip | awk '{print $2}')"
  echo "${ip//./-}.sslip.io"
}

# run_remote <args...>: envia remote.sh ao S3 e o executa na PyreApi via SSM; imprime a saída.
run_remote() {
  local here inst rsha key cid status
  here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  inst="$(api_instance_id)"
  [[ "$inst" != "None" && -n "$inst" ]] || { echo "EC2 PyreApi não encontrada" >&2; return 1; }
  rsha="$(sha256sum "$here/remote.sh" | cut -c1-16)"
  key="releases/remote-$rsha.sh"
  aws s3 cp --only-show-errors "$here/remote.sh" "s3://$ARTIFACT_BUCKET/$key"
  local args; args="$(printf '%q ' "$@")"
  local params
  params="$(node -e 'console.log(JSON.stringify({commands:[process.argv[1]],executionTimeout:["900"]}))' \
    "set -euo pipefail; aws s3 cp --only-show-errors s3://$ARTIFACT_BUCKET/$key /root/pyre-remote.sh --region $AWS_REGION; bash /root/pyre-remote.sh $args")"
  cid="$(aws ssm send-command --instance-ids "$inst" --document-name AWS-RunShellScript \
    --comment "PYRE $1" --parameters "$params" --query Command.CommandId --output text)"
  while :; do
    sleep 3
    status="$(aws ssm get-command-invocation --command-id "$cid" --instance-id "$inst" --query Status --output text 2>/dev/null || echo Pending)"
    case "$status" in Pending|InProgress|Delayed) continue ;; esac
    break
  done
  aws ssm get-command-invocation --command-id "$cid" --instance-id "$inst" --query StandardOutputContent --output text
  local err; err="$(aws ssm get-command-invocation --command-id "$cid" --instance-id "$inst" --query StandardErrorContent --output text)"
  [[ -n "$err" && "$err" != "None" ]] && echo "$err" >&2
  [[ "$status" == "Success" ]]
}
