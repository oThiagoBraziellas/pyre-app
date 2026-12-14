#!/usr/bin/env bash
# Mostra releases, serviço e /health da EC2 PyreApi.
source "$(dirname "$0")/lib.sh"
check_identity
run_remote status
