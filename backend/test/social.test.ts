import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newUser, startApi, type TestApi } from './helpers.ts';

let api: TestApi;
beforeAll(async () => { api = await startApi(); });
afterAll(async () => { await api.close(); });
let seq = 0;
async function user() {
  const u = await newUser(api), handle = `social_${++seq}`;
  const p = await api.call('POST', '/social/me', { token: u.token, body: { handle, name: handle, bio: '', accept: true } });
  expect(p.status).toBe(200);
  return { ...u, handle };
}
const post = (token: string, extra: Record<string, unknown> = {}) =>
  api.call('POST', '/social/posts', { token, body: { id: crypto.randomUUID(), kind: 'livre', text: 'Olá', audience: 'todos', ...extra } });
const follow = (token: string, handle: string, on = true) =>
  api.call('POST', `/social/people/${handle}/follow`, { token, body: { on } });
const block = (token: string, handle: string, on = true) =>
  api.call('POST', `/social/people/${handle}/block`, { token, body: { on } });

describe('social', () => {
  it('participação opcional, audiência e 404 indistinguível', async () => {
    const a = await user(), b = await user(), c = await newUser(api);
    expect((await api.call('GET', '/social/me', { token: c.token })).json.profile).toBeNull();
    expect((await api.call('GET', '/social/feed', { token: c.token })).json.error).toBe('sem_perfil');
    const privatePost = await post(a.token, { audience: 'seguidores' });
    expect(privatePost.status).toBe(201);
    expect((await api.call('GET', `/social/people/${a.handle}`, { token: b.token })).json.profile.posts).toBe(0);
    expect((await api.call('GET', `/social/posts/${privatePost.json.post.id}`, { token: b.token })).status).toBe(404);
    await follow(b.token, a.handle);
    expect((await api.call('GET', `/social/people/${a.handle}`, { token: b.token })).json.profile.posts).toBe(1);
    expect((await api.call('GET', `/social/posts/${privatePost.json.post.id}`, { token: b.token })).status).toBe(200);
    const clubId = crypto.randomUUID();
    await api.call('POST', '/social/clubs', { token: a.token, body: { id: clubId, name: 'Grupo social', about: '' } });
    await api.call('POST', `/social/clubs/${clubId}/join`, { token: b.token, body: { on: true } });
    await post(b.token, { audience: 'clube', clubId, kind: 'corrida' });
    await block(a.token, b.handle);
    expect((await api.call('GET', '/social/feed?scope=seguindo', { token: b.token })).json.posts).toEqual([]);
    const hidden = await api.call('GET', `/social/people/${a.handle}`, { token: b.token });
    const unknown = await api.call('GET', '/social/people/nobody_here', { token: b.token });
    expect(hidden).toEqual(unknown);
    expect((await api.call('GET', `/social/posts/${privatePost.json.post.id}`, { token: b.token })).status).toBe(404);
    expect((await api.call('GET', `/social/people/${b.handle}`, { token: a.token })).status).toBe(404);
    expect((await api.call('GET', `/social/chats/${a.handle}`, { token: b.token })).status).toBe(404);
    expect((await api.call('GET', `/social/chats/${b.handle}`, { token: a.token })).status).toBe(404);
    const club = await api.call('GET', `/social/clubs/${clubId}`, { token: a.token });
    expect(club.json.club.members).toBe(1);
    expect(club.json.members).toHaveLength(1);
    expect(club.json.ranking).toEqual([]);
    expect((await api.call('GET', '/social/notices', { token: a.token })).json.notices).toEqual([]);
  });
  it('idempotência, limites e canMessage', async () => {
    const a = await user(), b = await user();
    const uid = crypto.randomUUID();
    const first = await post(a.token, { id: uid });
    expect((await post(a.token, { id: uid, text: 'outro' })).json.post.text).toBe(first.json.post.text);
    const same = crypto.randomUUID();
    expect((await Promise.all([1, 2, 3].map(() => post(a.token, { id: same })))).every((r) => r.status < 300)).toBe(true);
    const cid = crypto.randomUUID();
    const comment = (text: string) => api.call('POST', `/social/posts/${uid}/comments`, { token: b.token, body: { id: cid, text } });
    expect((await comment('primeiro')).status).toBe(201);
    expect((await comment('segundo')).json.comment.text).toBe('primeiro');
    const like = () => api.call('POST', `/social/posts/${uid}/like`, { token: b.token, body: { on: true } });
    await like();
    expect((await like()).json.likes).toBe(1);
    expect((await api.call('GET', `/social/chats/${a.handle}`, { token: b.token })).json.canMessage).toBe(false);
    expect((await api.call('POST', `/social/chats/${a.handle}`, { token: b.token, body: { id: crypto.randomUUID(), text: 'oi' } })).json.error).toBe('sem_permissao');
    await follow(a.token, b.handle);
    expect((await api.call('GET', `/social/chats/${a.handle}`, { token: b.token })).json.canMessage).toBe(true);
    const mid = crypto.randomUUID();
    expect((await api.call('POST', `/social/chats/${a.handle}`, { token: b.token, body: { id: mid, text: 'oi' } })).status).toBe(201);
    expect((await api.call('POST', `/social/chats/${a.handle}`, { token: b.token, body: { id: mid, text: 'alterado' } })).json.message.text).toBe('oi');
    for (let i = 2; i < 20; i++) expect((await post(a.token)).status).toBe(201);
    expect((await post(a.token)).json.error).toBe('limite_diario');
  });
  it('três denúncias distintas escondem post; repetição não conta', async () => {
    const author = await user(), reporters = await Promise.all([user(), user(), user()]);
    const p = await post(author.token);
    expect((await api.call('POST', '/social/report', { token: reporters[0]!.token, body: { target: 'pessoa', id: author.handle, reason: 'spam' } })).json.received).toBe(true);
    for (const [i, r] of reporters.entries()) {
      const report = () => api.call('POST', '/social/report', { token: r.token, body: { target: 'post', id: p.json.post.id, reason: 'spam' } });
      expect((await report()).json.received).toBe(true);
      if (i === 0) await report();
      expect((await api.call('GET', `/social/posts/${p.json.post.id}`, { token: author.token })).status).toBe(i === 2 ? 404 : 200);
    }
  });
  it('JPEG inválido rejeitado e EXIF removido da mídia', async () => {
    const a = await user();
    expect((await post(a.token, { photo: { base64: Buffer.from('não é JPEG').toString('base64') } })).json.error).toBe('foto_invalida');
    const app1 = Buffer.from([0xff,0xe1,0x00,0x08,0x45,0x58,0x49,0x46,0x47,0x50]);
    const sof = Buffer.from([0xff,0xc0,0x00,0x0b,0x08,0x00,0x02,0x00,0x04,0x01,0x01,0x11,0x00]);
    const sos = Buffer.from([0xff,0xda,0x00,0x02,0x01,0x02,0xff,0x00,0xff,0xd0]);
    const jpeg = Buffer.concat([Buffer.from([0xff,0xd8]), app1, sof, sos, app1,
      Buffer.from([0xff,0xda,0x00,0x02,0x03,0x04,0xff,0xd9])]);
    const p = await post(a.token, { photo: { base64: jpeg.toString('base64') } });
    expect(p.status).toBe(201);
    expect(p.json.post.photoRatio).toBe(2);
    const image = await fetch(api.base + p.json.post.photo);
    const bytes = Buffer.from(await image.arrayBuffer());
    expect(image.headers.get('content-type')).toBe('image/jpeg');
    expect(image.headers.get('x-content-type-options')).toBe('nosniff');
    expect(bytes.includes(Buffer.from('EXIFGP'))).toBe(false);
    await api.call('DELETE', `/social/posts/${p.json.post.id}`, { token: a.token });
    expect((await fetch(api.base + p.json.post.photo)).status).toBe(404);
  });
  it('ranking semanal, saída com transferência, export e exclusão de conta', async () => {
    const a = await user(), b = await user(), c = await user();
    const clubId = crypto.randomUUID();
    expect((await api.call('POST', '/social/clubs', { token: a.token, body: { id: clubId, name: 'Corredores', about: '' } })).status).toBe(201);
    expect((await api.call('POST', `/social/clubs/${clubId}/join`, { token: b.token, body: { on: true } })).status).toBe(200);
    expect((await post(b.token, { kind: 'corrida', audience: 'clube', clubId })).status).toBe(201);
    const detail = await api.call('GET', `/social/clubs/${clubId}`, { token: a.token });
    expect(detail.json.ranking).toContainEqual(expect.objectContaining({ person: expect.objectContaining({ handle: b.handle }), days: 1 }));
    expect((await api.call('GET', '/account/export', { token: b.token })).json.social.social_posts).toHaveLength(1);
    expect((await api.call('DELETE', '/social/me', { token: a.token })).json.left).toBe(true);
    expect((await api.call('GET', `/social/clubs/${clubId}`, { token: b.token })).json.club.mine).toBe(true);
    await api.call('POST', `/social/clubs/${clubId}/join`, { token: c.token, body: { on: true } });
    expect((await api.call('POST', '/account/delete', { token: b.token, body: { password: 'senha-forte-1' } })).json.deleted).toBe(true);
    expect((await api.call('GET', `/social/clubs/${clubId}`, { token: c.token })).json.club.mine).toBe(true);
    expect((await api.call('GET', '/auth/me', { token: b.token })).status).toBe(401);
  });
  it('feed por clube, notificação sem repetir e bloqueio fora da exportação', async () => {
    const a = await user(), b = await user(), c = await user();
    const clubs = [crypto.randomUUID(), crypto.randomUUID()];
    for (const clubId of clubs) {
      await api.call('POST', '/social/clubs', { token: a.token, body: { id: clubId, name: 'Clube teste', about: '' } });
      await post(a.token, { audience: 'clube', clubId });
    }
    const only = await api.call('GET', `/social/feed?scope=clubes&club=${clubs[0]}`, { token: a.token });
    expect(only.json.posts.map((p: { club: { id: string } }) => p.club.id)).toEqual([clubs[0]]);
    expect((await api.call('GET', `/social/feed?scope=clubes&club=${clubs[0]}`, { token: b.token })).json.posts).toEqual([]);
    const p = await post(a.token);
    for (const on of [true, false, true]) await api.call('POST', `/social/posts/${p.json.post.id}/like`, { token: b.token, body: { on } });
    expect((await api.call('GET', '/social/notices', { token: a.token })).json.notices).toHaveLength(1);
    await follow(a.token, c.handle);
    await api.call('POST', `/social/chats/${a.handle}`, { token: c.token, body: { id: crypto.randomUUID(), text: 'oi' } });
    expect((await api.call('GET', '/social/me', { token: a.token })).json.unread.messages).toBe(1);
    await block(a.token, c.handle);
    expect((await api.call('GET', '/social/me', { token: a.token })).json.unread.messages).toBe(0);
    expect((await api.call('GET', '/account/export', { token: c.token })).json.social.social_blocks).toEqual([]);
  });
});
