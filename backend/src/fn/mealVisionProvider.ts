/**
 * Ponto de integração do modelo de visão do meal-vision.
 * Sem MEAL_VISION_API_KEY a rota responde 503 `indisponivel` (a cota já foi contada).
 * Provedores: bedrock (padrão, usa o papel IAM da instância, sem chave) e gemini (MEAL_VISION_API_KEY).
 * Modelo em MEAL_VISION_MODEL.
 */
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface MealItem { name: string; grams: number; id?: string }

let catalog: Map<string, string> | undefined;
/** Catálogo TACO (id → nome) empacotado com a release, o mesmo do app. */
function taco(): Map<string, string> {
  if (catalog) return catalog;
  const here = dirname(fileURLToPath(import.meta.url));
  const file = [join(here, 'taco.json'), join(here, '..', '..', '..', 'assets', 'data', 'taco.json'), join(here, '..', '..', 'assets', 'data', 'taco.json')].find(existsSync);
  const raw = file ? (JSON.parse(readFileSync(file, 'utf8')) as { id: string; name: string }[] | { foods: { id: string; name: string }[] }) : [];
  const foods = Array.isArray(raw) ? raw : raw.foods;
  catalog = new Map(foods.map((f) => [f.id, f.name]));
  return catalog;
}

export class ProviderUnavailable extends Error {}

export async function analyzeMealImage(
  imageBase64: string,
  mime: string,
  opts: { apiKey: string; provider: string },
): Promise<MealItem[]> {
  if (opts.provider === 'bedrock') return analyzeWithBedrock(imageBase64, mime);
  if (!opts.apiKey) throw new ProviderUnavailable('sem chave');
  if (opts.provider !== 'gemini') throw new ProviderUnavailable(`provedor desconhecido: ${opts.provider}`);
  const model = process.env.MEAL_VISION_MODEL ?? 'gemini-2.5-flash';
  const prompt =
    'Liste os alimentos visíveis nesta refeição com o peso estimado em gramas. ' +
    'Use nomes simples em português do Brasil, como aparecem na tabela TACO. Responda só o JSON.';
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': opts.apiKey },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: imageBase64 } }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'ARRAY',
          items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, grams: { type: 'NUMBER' } }, required: ['name', 'grams'] },
        },
      },
    }),
  });
  if (!res.ok) throw new ProviderUnavailable(`provedor respondeu ${res.status}`);
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = j.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
  const arr = JSON.parse(text) as unknown;
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((x): x is MealItem => typeof x?.name === 'string' && typeof x?.grams === 'number')
    .slice(0, 30)
    .map((x) => ({ name: x.name.slice(0, 120), grams: Math.max(0, Math.round(x.grams)) }));
}

function tacoPrompt(list: Map<string, string>) {
  return (
    'Identifique cada alimento visível nesta refeição e estime o peso em gramas da porção servida. ' +
    'Escolha, para cada alimento, o item mais próximo da lista da tabela TACO abaixo, preferindo a forma de preparo que aparece na foto ' +
    '(cozido, grelhado, frito) e não a crua. Se nada da lista servir, use id vazio e descreva o alimento em name. ' +
    'Ignore pratos, talheres e decoração. Responda somente um array JSON no formato [{"id":"taco-3","name":"Arroz, tipo 1, cozido","grams":120}].\n\n' +
    'Lista TACO (id|nome):\n' + [...list].map(([id, name]) => `${id}|${name}`).join('\n')
  );
}

let bedrock: BedrockRuntimeClient | undefined;

function cleanItems(arr: unknown, list: Map<string, string>): MealItem[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((x): x is MealItem => typeof x?.name === 'string' && typeof x?.grams === 'number' && x.grams > 0)
    .slice(0, 20)
    .map((x) => {
      const id = typeof x.id === 'string' && list.has(x.id) ? x.id : undefined;
      return { id, name: (id ? list.get(id)! : x.name).slice(0, 120), grams: Math.min(2000, Math.max(1, Math.round(x.grams))) };
    });
}

async function analyzeWithBedrock(imageBase64: string, mime: string): Promise<MealItem[]> {
  const raw = mime.split('/')[1] ?? '';
  const format = raw === 'jpg' ? 'jpeg' : raw;
  if (!['jpeg', 'png', 'webp', 'gif'].includes(format)) throw new ProviderUnavailable('formato sem suporte');
  const list = taco();
  bedrock ??= new BedrockRuntimeClient({ region: process.env.AWS_REGION ?? 'sa-east-1' });
  const model = process.env.MEAL_VISION_MODEL ?? 'global.anthropic.claude-haiku-4-5-20251001-v1:0';
  try {
    const out = await bedrock.send(
      new ConverseCommand({
        modelId: model,
        messages: [
          {
            role: 'user',
            content: [
              { image: { format: format as 'jpeg' | 'png' | 'webp' | 'gif', source: { bytes: Buffer.from(imageBase64, 'base64') } } },
              { text: tacoPrompt(list) },
            ],
          },
        ],
        inferenceConfig: { maxTokens: 1200, temperature: 0 },
      }),
      { abortSignal: AbortSignal.timeout(25_000) },
    );
    const text = out.output?.message?.content?.find((c) => 'text' in c)?.text ?? '[]';
    const m = text.match(/\[[\s\S]*\]/);
    return cleanItems(JSON.parse(m ? m[0] : '[]'), list);
  } catch (e) {
    throw new ProviderUnavailable(`bedrock: ${(e as Error).name}`);
  }
}
