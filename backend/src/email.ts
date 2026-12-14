import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

export interface Mail { to: string; subject: string; text: string; html: string }
export type MailSender = (m: Mail) => Promise<void>;

let ses: SESv2Client | undefined;

/** Envia pelo Amazon SES com o papel IAM da instância. Sem remetente configurado, só registra no log. */
export function makeSesSender(from: string, log: (m: string) => void): MailSender {
  return async (m) => {
    if (!from) {
      log(`e-mail não enviado (MAIL_FROM vazio): ${m.subject}`);
      throw new Error('remetente não configurado');
    }
    ses ??= new SESv2Client({ region: process.env.AWS_REGION ?? 'sa-east-1' });
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: `PYRE <${from}>`,
        Destination: { ToAddresses: [m.to] },
        Content: {
          Simple: {
            Subject: { Data: m.subject, Charset: 'UTF-8' },
            Body: { Text: { Data: m.text, Charset: 'UTF-8' }, Html: { Data: m.html, Charset: 'UTF-8' } },
          },
        },
      }),
    );
  };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function layout(title: string, lines: string[], cta: { label: string; url: string }, foot: string) {
  const text = `${title}\n\n${lines.join('\n\n')}\n\n${cta.label}: ${cta.url}\n\n${foot}\n\nPYRE`;
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#0b0b0c;font-family:Helvetica,Arial,sans-serif;color:#ececec">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px" cellpadding="0" cellspacing="0">
<tr><td style="font-size:20px;font-weight:700;letter-spacing:2px;color:#e0312b;padding-bottom:24px">PYRE</td></tr>
<tr><td style="font-size:22px;font-weight:700;padding-bottom:16px">${esc(title)}</td></tr>
${lines.map((l) => `<tr><td style="font-size:15px;line-height:22px;color:#c8c8c8;padding-bottom:12px">${esc(l)}</td></tr>`).join('')}
<tr><td style="padding:16px 0 24px"><a href="${esc(cta.url)}" style="display:inline-block;background:#e0312b;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 22px;border-radius:10px">${esc(cta.label)}</a></td></tr>
<tr><td style="font-size:13px;line-height:19px;color:#8a8a8a">${esc(foot)}<br><br>Se o botão não abrir, copie este endereço:<br><span style="word-break:break-all">${esc(cta.url)}</span></td></tr>
</table></td></tr></table></body></html>`;
  return { text, html };
}

export function verifyMail(to: string, url: string): Mail {
  return {
    to,
    subject: 'Confirme seu e-mail no PYRE',
    ...layout(
      'Confirme seu e-mail',
      ['Falta um passo para sua conta ficar ativa. Toque no botão abaixo. O link vale por 48 horas.'],
      { label: 'Confirmar e-mail', url },
      'Se você não criou uma conta no PYRE, ignore esta mensagem.',
    ),
  };
}

export function resetMail(to: string, url: string): Mail {
  return {
    to,
    subject: 'Redefinir sua senha do PYRE',
    ...layout(
      'Redefinir senha',
      ['Recebemos um pedido para trocar a senha da sua conta. O link vale por 1 hora e só pode ser usado uma vez.'],
      { label: 'Criar nova senha', url },
      'Se não foi você, ignore esta mensagem. Sua senha atual continua valendo.',
    ),
  };
}
