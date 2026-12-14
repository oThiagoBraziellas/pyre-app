#!/usr/bin/env bash
# Publica uma release nova da API na EC2 PyreApi de forma atômica:
# build local -> testes -> artefato no S3 -> diretório de release novo -> migrações -> troca de symlink -> restart
# -> health check. Se o health check falhar, volta sozinho para a release anterior.
# SKIP_TESTS=1 pula os testes de integração (não recomendado).
source "$(dirname "$0")/lib.sh"
HERE="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$HERE/../backend"
check_identity
# shellcheck disable=SC1090
source "$STATE_FILE"

log "Build local da API"
( cd "$BACKEND" && npm ci --no-audit --no-fund >/dev/null && npm run typecheck && npm run build )
if [[ "${SKIP_TESTS:-0}" != "1" ]]; then
  log "Testes de integração (Postgres em Docker)"
  "$BACKEND/test/run-integration.sh"
fi

VERSION="$(cat "$BACKEND/dist/VERSION")"
REL="$(date -u +%Y%m%d%H%M%S)-${VERSION}"
PKG="$(mktemp -d)/$REL.tgz"
tar -czf "$PKG" -C "$BACKEND/dist" .
SHA="$(sha256sum "$PKG" | awk '{print $1}')"
aws s3 cp --only-show-errors "$PKG" "s3://$ARTIFACT_BUCKET/releases/$REL.tgz"
rm -f "$PKG"
log "Release $REL enviada ao S3; publicando na $INSTANCE_ID"

run_remote deploy "$REL" "$SHA" "$DB_HOST" "https://$API_HOST"

log "Verificando pela internet: https://$API_HOST/health"
for _ in $(seq 1 40); do
  if out="$(curl -fsS --max-time 5 "https://$API_HOST/health" 2>/dev/null)"; then echo "$out"; exit 0; fi
  sleep 5
done
echo "A release está no ar internamente, mas o HTTPS público ainda não respondeu (certificado do Caddy?)." >&2
exit 1
