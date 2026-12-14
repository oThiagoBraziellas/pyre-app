import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isBlockedAddress } from '../src/ssrf.ts';
import { newUser, startApi, type TestApi } from './helpers.ts';

describe('isBlockedAddress', () => {
  it.each([
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0',
    '::1', '::', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:169.254.169.254', '::ffff:7f00:1', 'lixo',
  ])('bloqueia %s', (a) => expect(isBlockedAddress(a)).toBe(true));
  it.each(['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111'])('permite %s', (a) => expect(isBlockedAddress(a)).toBe(false));
});

describe('/fn/ical-proxy', () => {
  let api: TestApi;
  let token: string;
  beforeAll(async () => {
    // Resolvedor falso: simula um domínio público que aponta para a rede interna (rebinding).
    api = await startApi({}, {
      icalResolver: async (h) =>
        h === 'interno.exemplo' ? [{ address: '10.0.0.5', family: 4 }]
        : h === 'metadata.exemplo' ? [{ address: '169.254.169.254', family: 4 }]
        : h === 'misto.exemplo' ? [{ address: '8.8.8.8', family: 4 }, { address: '127.0.0.1', family: 4 }]
        : [],
    });
    token = (await newUser(api)).token;
  });
  afterAll(async () => { await api.close(); });
  const call = (url: unknown) => api.call('POST', '/fn/ical-proxy', { token, body: { url } });

  it('exige login', async () => {
    expect((await api.call('POST', '/fn/ical-proxy', { body: { url: 'https://x.com' } })).status).toBe(401);
  });
  it.each(['http://exemplo.com/a.ics', 'ftp://exemplo.com', 'https://u:p@exemplo.com/a.ics', 'https://exemplo.com:8443/a', 'nada', 42])(
    'recusa URL %s', async (u) => {
      const r = await call(u);
      expect(r.status).toBe(400);
      expect(r.json.error).toBe('url_invalida');
    });
  it.each([
    'https://127.0.0.1/a.ics', 'https://169.254.169.254/latest/meta-data/', 'https://[::1]/a.ics',
    'https://interno.exemplo/a.ics', 'https://metadata.exemplo/', 'https://misto.exemplo/a.ics', 'webcal://10.0.0.1/a.ics',
  ])('bloqueia destino privado %s', async (u) => {
    const r = await call(u);
    expect(r.status).toBe(403);
    expect(r.json.error).toBe('destino_bloqueado');
  });
});
