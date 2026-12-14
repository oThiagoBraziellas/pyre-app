#!/usr/bin/env node
// Gera assets/data/taco.json a partir do CSV processado da TACO 4ª ed. (NEPA/UNICAMP, 2011).
// Fonte: github.com/brolesi/taco (commit fixado abaixo), derivado da planilha oficial
// Taco_4a_edicao_2011.xls. Nesse CSV, "Tr" (traço) vem como 1e-5 e "NA" vem vazio: ambos viram 0.
// Uso: node scripts/build-taco.mjs [caminho-local-do-csv]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const COMMIT = 'ed37fe8b224be49467f7648c7bc84dca9590685c';
const URL = `https://raw.githubusercontent.com/brolesi/taco/${COMMIT}/data/processed/taco/taco_composicao.csv`;
const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, '../assets/data/taco.json');

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function num(v, digits) {
  if (v === undefined || v === '' || /^(NA|Tr|\*)$/i.test(v.trim())) return 0;
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 1e-5) return 0; // 1e-5 = traço
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

const local = process.argv[2];
const text = local ? await readFile(local, 'utf8') : await (await fetch(URL)).text();
const [header, ...data] = parseCsv(text);
const col = (name) => {
  const i = header.indexOf(name);
  if (i < 0) throw new Error(`coluna ausente: ${name}`);
  return i;
};
const I = {
  id: col('numero_alimento'), name: col('descricao'), kcal: col('energia_kcal'),
  p: col('proteina_g'), c: col('carboidrato_g'), g: col('lipideos_g'), group: col('categoria'),
};
const foods = data.map((r) => ({
  id: `taco-${r[I.id]}`,
  name: r[I.name].trim(),
  kcal: num(r[I.kcal], 0),
  proteinG: num(r[I.p], 1),
  carbsG: num(r[I.c], 1),
  fatG: num(r[I.g], 1),
  group: r[I.group].trim(),
}));

const check = (name, kcal, p) => {
  const f = foods.find((x) => x.name === name);
  if (!f) throw new Error(`não encontrado: ${name}`);
  if (Math.abs(f.kcal - kcal) > 2 || (p !== undefined && Math.abs(f.proteinG - p) > 1)) {
    throw new Error(`valor inesperado em ${name}: ${JSON.stringify(f)}`);
  }
};
check('Frango, peito, sem pele, grelhado', 159, 32);
check('Arroz, tipo 1, cozido', 128);
if (foods.length < 590) throw new Error(`poucos itens: ${foods.length}`);

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(foods, null, 0).replace(/\},\{/g, '},\n{') + '\n');
console.log(`taco.json: ${foods.length} itens`);
