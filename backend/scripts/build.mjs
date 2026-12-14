// Empacota a API em arquivos únicos (sem node_modules no servidor) em dist/.
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
await build({
  entryPoints: { server: 'src/server.ts', migrate: 'src/migrate-cli.ts', admin: 'src/admin.ts' },
  outdir: 'dist',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  external: ['pg-native'],
  sourcemap: false,
  legalComments: 'none',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
cpSync('db/migrations', 'dist/migrations', { recursive: true });
cpSync('../assets/data/taco.json', 'dist/taco.json');
let version = process.env.VERSION;
if (!version) {
  try {
    version = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const dirty = execSync('git status --porcelain -- .', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    if (dirty) version += '-dirty';
  } catch { version = 'dev'; }
}
writeFileSync('dist/VERSION', version + '\n');
console.log(`build ok: dist/ (versão ${version})`);
