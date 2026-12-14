#!/usr/bin/env bash
# Comandos administrativos na API (credencial de admin do banco fica só na EC2).
# Ex.: infra/admin.sh delete-user teste@exemplo.com
source "$(dirname "$0")/lib.sh"
check_identity
run_remote admin "$@"
