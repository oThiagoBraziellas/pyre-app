#!/bin/bash
# Bootstrap da EC2 PyreApi (Amazon Linux 2023 arm64). Os marcadores __X__ são trocados pelo up.sh.
set -euxo pipefail

dnf -y install tar gzip xz jq
# swap de 1 GB (t4g.micro tem 1 GB de RAM)
if [ ! -f /swapfile ]; then
  dd if=/dev/zero of=/swapfile bs=1M count=1024; chmod 600 /swapfile; mkswap /swapfile; swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# Node.js (binário oficial, verificado por SHA-256)
cd /tmp
curl -fsSLo node.tar.xz "https://nodejs.org/dist/v__NODE_VERSION__/node-v__NODE_VERSION__-linux-arm64.tar.xz"
echo "__NODE_SHA256__  node.tar.xz" | sha256sum -c -
mkdir -p /opt/node && tar -xJf node.tar.xz -C /opt/node --strip-components=1
ln -sf /opt/node/bin/node /usr/local/bin/node

# Caddy (binário oficial, verificado por SHA-512)
curl -fsSLo caddy.tar.gz "https://github.com/caddyserver/caddy/releases/download/v__CADDY_VERSION__/caddy___CADDY_VERSION___linux_arm64.tar.gz"
echo "__CADDY_SHA512__  caddy.tar.gz" | sha512sum -c -
tar -xzf caddy.tar.gz caddy && install -m 755 caddy /usr/local/bin/caddy
id caddy || useradd --system --home /var/lib/caddy --create-home --shell /sbin/nologin caddy
mkdir -p /etc/caddy
cat > /etc/caddy/Caddyfile <<'CADDY'
{
	admin off
}
__HOST__ {
	encode gzip
	request_body {
		max_size 12MB
	}
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		-Server
	}
	reverse_proxy 127.0.0.1:8080
}
CADDY
cat > /etc/systemd/system/caddy.service <<'UNIT'
[Unit]
Description=Caddy (PYRE)
After=network-online.target
Wants=network-online.target
[Service]
User=caddy
Group=caddy
ExecStart=/usr/local/bin/caddy run --environ --config /etc/caddy/Caddyfile
ExecReload=/usr/local/bin/caddy reload --config /etc/caddy/Caddyfile
Environment=XDG_DATA_HOME=/var/lib/caddy XDG_CONFIG_HOME=/var/lib/caddy
AmbientCapabilities=CAP_NET_BIND_SERVICE
Restart=on-failure
LimitNOFILE=1048576
[Install]
WantedBy=multi-user.target
UNIT

# Usuário e diretórios da API
id pyre || useradd --system --home /opt/pyre --shell /sbin/nologin pyre
mkdir -p /opt/pyre/releases /opt/pyre/shared
chown -R root:root /opt/pyre && chmod 755 /opt/pyre /opt/pyre/releases
chown root:pyre /opt/pyre/shared && chmod 750 /opt/pyre/shared
curl -fsSLo /opt/pyre/shared/rds-ca.pem https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem
chmod 644 /opt/pyre/shared/rds-ca.pem

cat > /etc/systemd/system/pyre-api.service <<'UNIT'
[Unit]
Description=PYRE API
After=network-online.target
Wants=network-online.target
ConditionPathExists=/opt/pyre/current/server.mjs
[Service]
User=pyre
Group=pyre
WorkingDirectory=/opt/pyre/current
EnvironmentFile=/opt/pyre/shared/api.env
ExecStart=/usr/local/bin/node /opt/pyre/current/server.mjs
Restart=always
RestartSec=2
MemoryMax=600M
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadOnlyPaths=/opt/pyre
[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now caddy
systemctl enable pyre-api
touch /var/lib/pyre-bootstrap-done
