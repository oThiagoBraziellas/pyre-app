import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import type { Pool } from 'pg';
import { HttpError, bad, isObject, localDay } from '../http.ts';

export const CHAT_DAILY = 40;
const MAX_MSG = 1200;
const MAX_CONTEXT = 2500;

export type ChatModel = (system: string, messages: { role: 'user' | 'assistant'; text: string }[]) => Promise<string>;

let client: BedrockRuntimeClient | undefined;

export function makeBedrockChat(modelId: string): ChatModel {
  return async (system, messages) => {
    client ??= new BedrockRuntimeClient({ region: process.env.AWS_REGION ?? 'sa-east-1' });
    const out = await client.send(
      new ConverseCommand({
        modelId,
        system: [{ text: system }],
        messages: messages.map((m) => ({ role: m.role, content: [{ text: m.text }] })),
        inferenceConfig: { maxTokens: 600, temperature: 0.4 },
      }),
      { abortSignal: AbortSignal.timeout(25_000) },
    );
    return out.output?.message?.content?.find((c) => 'text' in c)?.text?.trim() ?? '';
  };
}

const SYSTEM = `Você é o assistente do PYRE, um app de rotina com treino, alimentação, sono, estudos e hábitos.
Responda em português do Brasil, em até 4 frases curtas, com tom direto e calmo. Sem emojis, sem travessão, sem listas e sem markdown.
Use só os dados do resumo do dia enviado pelo app. Se faltar um dado, diga que falta; nunca invente números.
Não dê diagnóstico médico nem prescreva remédio, dieta clínica ou suplemento. Em sinais de risco (dor no peito,
desmaio, lesão, transtorno alimentar), oriente procurar um profissional de saúde.
Você não registra nada sozinho: quando o usuário quiser registrar algo, diga a frase exata que ele pode enviar,
por exemplo "bebi 500 ml de água", "comi 2 ovos e 1 pão" ou "estudei 40 min de inglês".`;

/** Conversa com o modelo usando só um resumo do dia, sem nome, e-mail ou identificadores. */
export async function chat(pool: Pool, userId: string, body: unknown, model: ChatModel) {
  if (!isObject(body)) throw bad('corpo_invalido', 'Envie { message, context }.');
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) throw bad('mensagem_vazia', 'Escreva uma mensagem.');
  if (message.length > MAX_MSG) throw bad('mensagem_longa', `Use até ${MAX_MSG} caracteres.`);
  const context = typeof body.context === 'string' ? body.context.slice(0, MAX_CONTEXT) : '';
  const history = Array.isArray(body.history)
    ? body.history
        .filter((h): h is { role: 'user' | 'assistant'; text: string } =>
          isObject(h) && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string')
        .slice(-6)
        .map((h) => ({ role: h.role, text: h.text.slice(0, MAX_MSG) }))
    : [];
  const r = await pool.query<{ count: number }>(
    `insert into chat_usage (user_id, day, count) values ($1, $2, 1)
     on conflict (user_id, day) do update set count = chat_usage.count + 1 where chat_usage.count < $3
     returning count`,
    [userId, localDay(), CHAT_DAILY],
  );
  const used = r.rows[0]?.count;
  if (used === undefined) throw new HttpError(429, 'limite_diario', `Você usou as ${CHAT_DAILY} conversas de hoje. Amanhã libera de novo.`);
  // A primeira mensagem do histórico precisa ser do usuário.
  while (history.length && history[0]!.role !== 'user') history.shift();
  const messages = [...history, { role: 'user' as const, text: context ? `Resumo do dia:\n${context}\n\nPergunta: ${message}` : message }];
  let reply: string;
  try {
    reply = await model(SYSTEM, messages);
  } catch {
    await pool.query('update chat_usage set count = count - 1 where user_id = $1 and day = $2 and count > 0', [userId, localDay()]);
    throw new HttpError(503, 'indisponivel', 'O assistente está fora do ar agora. Tente de novo em instantes.');
  }
  if (!reply) throw new HttpError(503, 'indisponivel', 'O assistente não respondeu. Tente de novo.');
  return { reply: reply.slice(0, 2000), remainingToday: CHAT_DAILY - used };
}
