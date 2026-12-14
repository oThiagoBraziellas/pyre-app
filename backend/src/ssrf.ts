import { BlockList, isIP } from 'node:net';
import { lookup as dnsLookup } from 'node:dns/promises';
import https from 'node:https';
import { HttpError } from './http.ts';

const blocked = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(net, prefix, 'ipv4');
for (const [net, prefix] of [
  ['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8],
  ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['100::', 64], ['2001:db8::', 32], ['2001::', 23], ['2002::', 16],
] as const) blocked.addSubnet(net, prefix, 'ipv6');

/** true se o endereço for privado, loopback, link-local (inclui 169.254.169.254), reservado etc. */
export function isBlockedAddress(addr: string): boolean {
  const fam = isIP(addr);
  if (fam === 4) return blocked.check(addr, 'ipv4');
  if (fam === 6) {
    const lower = addr.toLowerCase();
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
    if (mapped?.[1]) return blocked.check(mapped[1], 'ipv4');
    if (lower.startsWith('::ffff:')) return true; // forma hex de IPv4 mapeado
    return blocked.check(addr, 'ipv6');
  }
  return true;
}

export type Resolver = (host: string) => Promise<{ address: string; family: number }[]>;
const defaultResolver: Resolver = (host) => dnsLookup(host, { all: true, verbatim: true });

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;

function parseTarget(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new HttpError(400, 'url_invalida', 'URL inválida.');
  }
  if (u.protocol !== 'https:') throw new HttpError(400, 'url_invalida', 'Só aceitamos URLs https.');
  if (u.username || u.password) throw new HttpError(400, 'url_invalida', 'URL com credenciais não é aceita.');
  if (u.port && u.port !== '443') throw new HttpError(400, 'url_invalida', 'Só a porta 443 é aceita.');
  return u;
}

async function vet(u: URL, resolve: Resolver): Promise<{ address: string; family: number }> {
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = isIP(host) ? [{ address: host, family: isIP(host) }] : await resolve(host).catch(() => []);
  if (!addrs.length) throw new HttpError(502, 'falha_busca', 'Não foi possível resolver o endereço do calendário.');
  if (addrs.some((a) => isBlockedAddress(a.address)))
    throw new HttpError(403, 'destino_bloqueado', 'Este endereço não é permitido.');
  // A VPC não tem IPv6: prefere IPv4.
  return addrs.find((a) => a.family === 4) ?? addrs[0]!;
}

function fetchOnce(u: URL, pinned: { address: string; family: number }, deadline: number) {
  return new Promise<{ status: number; location?: string; body?: string }>((resolve, reject) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return reject(new HttpError(504, 'tempo_esgotado', 'O calendário demorou demais para responder.'));
    const req = https.request(
      {
        protocol: 'https:',
        hostname: u.hostname.replace(/^\[|\]$/g, ''),
        port: 443,
        path: u.pathname + u.search,
        method: 'GET',
        servername: isIP(u.hostname) ? undefined : u.hostname,
        headers: { 'User-Agent': 'PYRE-ical-proxy/1.0', Accept: 'text/calendar, text/plain, */*' },
        // Conecta exatamente no IP verificado (evita DNS rebinding).
        lookup: ((_h: string, o: { all?: boolean }, cb: (...a: unknown[]) => void) =>
          o?.all ? cb(null, [pinned]) : cb(null, pinned.address, pinned.family)) as never,
        timeout: remaining,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          return resolve({ status, location: res.headers.location });
        }
        let size = 0;
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) {
            req.destroy();
            reject(new HttpError(413, 'muito_grande', 'O calendário passa de 2 MB.'));
            return;
          }
          chunks.push(c);
        });
        res.on('end', () => resolve({ status, body: Buffer.concat(chunks).toString('utf8') }));
        res.on('error', reject);
      },
    );
    const timer = setTimeout(() => req.destroy(new HttpError(504, 'tempo_esgotado', 'O calendário demorou demais para responder.')), remaining);
    req.on('timeout', () => req.destroy(new HttpError(504, 'tempo_esgotado', 'O calendário demorou demais para responder.')));
    req.on('error', (e) => reject(e instanceof HttpError ? e : new HttpError(502, 'falha_busca', 'Não foi possível buscar o calendário.')));
    req.on('close', () => clearTimeout(timer));
    req.end();
  });
}

export async function fetchIcs(rawUrl: unknown, resolve: Resolver = defaultResolver): Promise<string> {
  if (typeof rawUrl !== 'string' || rawUrl.length > 2048) throw new HttpError(400, 'url_invalida', 'URL inválida.');
  const deadline = Date.now() + TIMEOUT_MS;
  let u = parseTarget(rawUrl.replace(/^webcal:\/\//i, 'https://'));
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const pinned = await vet(u, resolve);
    const r = await fetchOnce(u, pinned, deadline);
    if (r.location) {
      u = parseTarget(new URL(r.location, u).toString());
      continue;
    }
    if (r.status < 200 || r.status >= 300) throw new HttpError(502, 'falha_busca', `O calendário respondeu ${r.status}.`);
    return r.body ?? '';
  }
  throw new HttpError(502, 'falha_busca', 'Redirecionamentos demais.');
}
