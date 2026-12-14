/**
 * Ponto de integração do modelo de visão do meal-vision.
 * Sem MEAL_VISION_API_KEY a rota responde 503 `indisponivel` (a cota já foi contada).
 * Provedor implementado: Google Gemini (MEAL_VISION_PROVIDER=gemini, modelo em MEAL_VISION_MODEL).
 * Este caminho ainda não foi exercitado com chave real; teste antes de ligar em produção.
 */
export interface MealItem { name: string; grams: number }

export class ProviderUnavailable extends Error {}

export async function analyzeMealImage(
  imageBase64: string,
  mime: string,
  opts: { apiKey: string; provider: string },
): Promise<MealItem[]> {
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
