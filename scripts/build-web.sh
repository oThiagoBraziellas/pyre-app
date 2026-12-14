#!/usr/bin/env bash
# Build web para a Vercel. A Vercel descarta pastas node_modules no envio,
# então os assets do Expo (fontes, wasm do SQLite) vão para assets/vendor.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
npx expo export -p web
mv dist/assets/node_modules dist/assets/vendor
grep -rl "assets/node_modules" dist/_expo dist/index.html | xargs -r sed -i 's#assets/node_modules/#assets/vendor/#g'
! grep -rq "assets/node_modules" dist/_expo dist/index.html
# Na pasta publicada só vão rotas e cabeçalhos (sem comandos de build).
node -e 'const v=require("./vercel.json");require("fs").writeFileSync("dist/vercel.json",JSON.stringify({rewrites:v.rewrites,headers:v.headers},null,2))'
