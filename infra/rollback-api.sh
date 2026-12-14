#!/usr/bin/env bash
# Volta a API para a release anterior (troca de symlink + restart) e mostra o estado.
source "$(dirname "$0")/lib.sh"
check_identity
run_remote rollback
run_remote status
