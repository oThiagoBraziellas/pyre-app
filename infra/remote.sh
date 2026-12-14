#!/usr/bin/env bash
# Executado NA EC2 PyreApi (como root, via SSM). Nunca imprime segredos.
#   remote.sh deploy <release> <sha256> <db_host> <public_url>
#   remote.sh rollback
#   remote.sh status
#   remote.sh admin <args...>          (ex.: admin delete-user teste@x.com)
set -euo pipefail
export AWS_REGION=sa-east-1 AWS_DEFAULT_REGION=sa-east-1
ROOT=/opt/pyre
BUCKET="pyre-artifacts-899810483921"
SECRET="pyre/api"
KEEP=4

health() { # health <versão esperada ou vazio>
  local want="$1" body
  for _ in $(seq 1 30); do
    body="$(curl -fsS --max-time 3 http://127.0.0.1:8080/health 2>/dev/null || true)"
    if [[ -n "$body" ]] && jq -e '.db == true' >/dev/null 2>&1 <<<"$body"; then
      if [[ -z "$want" ]] || [[ "$(jq -r .version <<<"$body")" == "$want" ]]; then echo "$body"; return 0; fi
    fi
    sleep 1
  done
  return 1
}

switch_to() { # troca atômica do symlink current
  ln -sfn "$1" "$ROOT/current.new"
  mv -T "$ROOT/current.new" "$ROOT/current"
}

write_env() { # write_env <db_host> <public_url> <versão>
  local json; json="$(aws secretsmanager get-secret-value --secret-id "$SECRET" --query SecretString --output text)"
  umask 027
  {
    echo "NODE_ENV=production"
    echo "PORT=8080"
    echo "TRUST_PROXY=1"
    echo "VERSION=$3"   # usado só se a release não tiver arquivo VERSION
    echo "PUBLIC_URL=$2"
    echo "DB_HOST=$1"
    echo "DB_NAME=pyre"
    echo "DB_APP_USER=pyre_app"
    [[ "$1" == 127.0.0.1 || "$1" == localhost ]] || echo "DB_SSL_CA=$ROOT/shared/rds-ca.pem"
    jq -r 'to_entries[] | select(.key != "DB_ADMIN_PASSWORD") | "\(.key)=\(.value)"' <<<"$json"
  } > "$ROOT/shared/api.env.new"
  chown root:pyre "$ROOT/shared/api.env.new"; chmod 640 "$ROOT/shared/api.env.new"
  mv -f "$ROOT/shared/api.env.new" "$ROOT/shared/api.env"
  umask 077
  {
    echo "DB_HOST=$1"; echo "DB_NAME=pyre"; echo "DB_ADMIN_USER=pyreadmin"; echo "DB_APP_USER=pyre_app"
    [[ "$1" == 127.0.0.1 || "$1" == localhost ]] || echo "DB_SSL_CA=$ROOT/shared/rds-ca.pem"
    jq -r 'to_entries[] | select(.key == "DB_ADMIN_PASSWORD" or .key == "DB_APP_PASSWORD") | "\(.key)=\(.value)"' <<<"$json"
  } > "$ROOT/shared/admin.env.new"
  chmod 600 "$ROOT/shared/admin.env.new"
  mv -f "$ROOT/shared/admin.env.new" "$ROOT/shared/admin.env"
}

as_admin() { # roda node com as credenciais de administrador do banco (só root lê admin.env)
  ( set -a; . "$ROOT/shared/admin.env"; set +a; /usr/local/bin/node "$@" )
}

prune() {
  local cur prev
  cur="$(readlink -f "$ROOT/current" || true)"; prev="$(cat "$ROOT/shared/previous" 2>/dev/null || true)"
  ls -1dt "$ROOT"/releases/*/ 2>/dev/null | sed 's:/$::' | tail -n +$((KEEP + 1)) | while read -r d; do
    [[ "$d" == "$cur" || "$d" == "$prev" ]] && continue
    rm -rf "$d"; echo "release antiga removida: $(basename "$d")"
  done
}

cmd="${1:-}"; shift || true
case "$cmd" in
  deploy)
    REL="$1"; SHA="$2"; DB_HOST="$3"; PUBLIC_URL="$4"
    [[ -f /var/lib/pyre-bootstrap-done ]] || { echo "bootstrap da instância ainda não terminou"; exit 1; }
    DIR="$ROOT/releases/$REL"
    [[ -e "$DIR" ]] && { echo "release $REL já existe"; exit 1; }
    TMP="$(mktemp -d)"
    aws s3 cp --only-show-errors "s3://$BUCKET/releases/$REL.tgz" "$TMP/r.tgz"
    echo "$SHA  $TMP/r.tgz" | sha256sum -c --quiet -
    mkdir -p "$DIR.tmp" && tar -xzf "$TMP/r.tgz" -C "$DIR.tmp" && rm -rf "$TMP"
    chown -R root:root "$DIR.tmp"; chmod -R a+rX,go-w "$DIR.tmp"
    mv "$DIR.tmp" "$DIR"
    VERSION="$(cat "$DIR/VERSION")"
    write_env "$DB_HOST" "$PUBLIC_URL" "$VERSION"
    echo "--> migrações"
    as_admin "$DIR/migrate.mjs"
    PREV="$(readlink -f "$ROOT/current" 2>/dev/null || true)"
    [[ -n "$PREV" ]] && echo "$PREV" > "$ROOT/shared/previous"
    switch_to "$DIR"
    systemctl restart pyre-api
    if body="$(health "$VERSION")"; then
      echo "OK: release $REL no ar: $body"
      systemctl is-active --quiet caddy || systemctl restart caddy
      prune
    else
      echo "FALHA no health check da release $REL"
      journalctl -u pyre-api -n 30 --no-pager | sed -E 's/(PASSWORD|SECRET|PRIVATE)[^ ]*/\1=***/g' || true
      if [[ -n "$PREV" && -d "$PREV" ]]; then
        switch_to "$PREV"; systemctl restart pyre-api
        health "" >/dev/null && echo "ROLLBACK automático para $(basename "$PREV") concluído" || echo "ROLLBACK falhou também"
      fi
      exit 1
    fi
    ;;
  rollback)
    CUR="$(readlink -f "$ROOT/current")"
    PREV="$(cat "$ROOT/shared/previous" 2>/dev/null || true)"
    if [[ -z "$PREV" || ! -d "$PREV" || "$PREV" == "$CUR" ]]; then
      PREV="$(ls -1dt "$ROOT"/releases/*/ | sed 's:/$::' | grep -vx "$CUR" | head -1 || true)"
    fi
    [[ -n "$PREV" && -d "$PREV" ]] || { echo "nenhuma release anterior"; exit 1; }
    switch_to "$PREV"; echo "$CUR" > "$ROOT/shared/previous"
    systemctl restart pyre-api
    health "" && echo "OK: rollback para $(basename "$PREV")"
    ;;
  status)
    echo "current: $(readlink -f "$ROOT/current" 2>/dev/null || echo nenhuma)"
    echo "previous: $(cat "$ROOT/shared/previous" 2>/dev/null || echo nenhuma)"
    ls -1t "$ROOT/releases" || true
    systemctl is-active pyre-api caddy || true
    curl -fsS --max-time 3 http://127.0.0.1:8080/health || true; echo
    ;;
  admin)
    as_admin "$(readlink -f "$ROOT/current")/admin.mjs" "$@"
    ;;
  dbsetup)
    # Postgres 17 local (só 127.0.0.1), papéis e banco; idempotente. Não imprime segredos.
    growpart /dev/nvme0n1 1 >/dev/null 2>&1 || true; xfs_growfs / >/dev/null 2>&1 || true
    dnf -y install postgresql17-server postgresql17 >/dev/null
    [[ -d /var/lib/pgsql/data/base ]] || postgresql-setup --initdb
    CONF=/var/lib/pgsql/data/postgresql.conf
    if ! grep -q '^# pyre' "$CONF"; then
      cat >> "$CONF" <<'PGC'
# pyre
listen_addresses = '127.0.0.1'
max_connections = 40
shared_buffers = 192MB
effective_cache_size = 768MB
work_mem = 4MB
maintenance_work_mem = 64MB
password_encryption = scram-sha-256
log_min_duration_statement = 500
PGC
    fi
    sed -i -E 's#^(host\s+all\s+all\s+(127\.0\.0\.1/32|::1/128)\s+)ident#\1scram-sha-256#' /var/lib/pgsql/data/pg_hba.conf
    systemctl enable --now postgresql; systemctl restart postgresql
    json="$(aws secretsmanager get-secret-value --secret-id "$SECRET" --query SecretString --output text)"
    ADM="$(jq -r .DB_ADMIN_PASSWORD <<<"$json")"; APP="$(jq -r .DB_APP_PASSWORD <<<"$json")"
    sudo -u postgres psql -v ON_ERROR_STOP=1 -v adm="$ADM" -v app="$APP" >/dev/null <<'SQL'
select format('create role pyreadmin login createrole password %L', :'adm') where not exists (select from pg_roles where rolname='pyreadmin') \gexec
select format('create role pyre_app login password %L', :'app') where not exists (select from pg_roles where rolname='pyre_app') \gexec
select format('alter role pyreadmin password %L', :'adm') \gexec
select format('alter role pyre_app password %L', :'app') \gexec
select 'grant pyre_app to pyreadmin with admin option' \gexec
select 'create database pyre owner pyreadmin' where not exists (select from pg_database where datname='pyre') \gexec
SQL
    # backup diário no S3 (retenção por regra do bucket)
    cat > /usr/local/bin/pyre-backup.sh <<'BK'
#!/bin/bash
set -euo pipefail
f="pyre-$(date -u +%Y%m%dT%H%M%SZ).dump"
sudo -u postgres pg_dump -Fc pyre | aws s3 cp --only-show-errors - "s3://pyre-artifacts-899810483921/backups/$f" --region sa-east-1
echo "backup ok: $f"
BK
    chmod 755 /usr/local/bin/pyre-backup.sh
    cat > /etc/systemd/system/pyre-backup.service <<'U'
[Unit]
Description=Backup diario do banco PYRE
[Service]
Type=oneshot
ExecStart=/usr/local/bin/pyre-backup.sh
U
    cat > /etc/systemd/system/pyre-backup.timer <<'U'
[Unit]
Description=Backup diario do banco PYRE
[Timer]
OnCalendar=*-*-* 06:00:00
Persistent=true
[Install]
WantedBy=timers.target
U
    systemctl daemon-reload; systemctl enable --now pyre-backup.timer
    echo "OK: postgres local pronto ($(sudo -u postgres psql -Atc 'show server_version'))"
    ;;
  dbcopy)
    # dbcopy <host_rds>: copia o banco do RDS para o Postgres local
    SRC="$1"
    json="$(aws secretsmanager get-secret-value --secret-id "$SECRET" --query SecretString --output text)"
    export PGPASSWORD="$(jq -r .DB_ADMIN_PASSWORD <<<"$json")"
    echo "origem (RDS): $(PGSSLMODE=require psql -h "$SRC" -U pyreadmin -d pyre -Atc 'select count(*) from users') usuários"
    PGSSLMODE=require pg_dump -h "$SRC" -U pyreadmin -d pyre -Fc --no-owner --no-privileges -f /tmp/pyre-rds.dump
    pg_restore -h 127.0.0.1 -U pyreadmin -d pyre --no-owner --clean --if-exists /tmp/pyre-rds.dump
    rm -f /tmp/pyre-rds.dump
    echo "destino (local): $(psql -h 127.0.0.1 -U pyreadmin -d pyre -Atc 'select count(*) from users') usuários"
    ;;
  *) echo "comando desconhecido: $cmd"; exit 2 ;;
esac
