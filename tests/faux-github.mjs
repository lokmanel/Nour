/* Un GitHub de poche, en mémoire, avec les mêmes refus que le vrai (409, 304, 404...). */
import { createHash } from 'node:crypto';
export class FauxGitHub {
  constructor() { this.fichiers = new Map(); this.blobs = new Map(); this.version = 0; this.prive = true; this.jeton = 'github_pat_ESSAI'; this.horsLigne = new Set(); this.journal = []; this.conflits = 0; this.lent = 0; }
  sha(t) { return createHash('sha1').update(t).digest('hex'); }
  repondre(req) {
    const u = new URL(req.url), m = req.methode, ch = decodeURIComponent(u.pathname);
    this.journal.push(`${m} ${ch}`);
    const r = (statut, corps, entetes = {}) => ({ statut, corps: corps === undefined ? '' : JSON.stringify(corps), entetes });
    if (req.entetes.authorization !== `Bearer ${this.jeton}`) return r(401, { message: 'Bad credentials' });
    if (ch === '/user') return r(200, { login: 'parent' });
    const base = '/repos/parent/petite-fee-carnet';
    if (!ch.startsWith(base)) return r(404, { message: 'Not Found' });
    const reste = ch.slice(base.length);
    if (reste === '') return r(200, { private: this.prive });
    if (reste === '/commits') {
      if (!this.version) return r(409, { message: 'Git Repository is empty.' });
      const etag = `W/"${this.version}"`;
      if (req.entetes['if-none-match'] === etag) return r(304, undefined, { etag });
      return r(200, [{ sha: `c${this.version}`, commit: { tree: { sha: `t${this.version}` } } }], { etag });
    }
    if (reste.startsWith('/git/trees/')) return r(200, { tree: [...this.fichiers].map(([path, sha]) => ({ path, sha, type: 'blob' })) });
    if (reste.startsWith('/git/blobs/')) { const b = this.blobs.get(reste.slice(11)); return b ? r(200, { content: b.replace(/(.{60})/g, '$1\n') }) : r(404, {}); }
    if (reste.startsWith('/contents/') && m === 'PUT') {
      const path = reste.slice(10), c = JSON.parse(req.corps), la = this.fichiers.get(path);
      if (la && !c.sha) { this.conflits++; return r(422, { message: 'Invalid request. "sha" wasn\'t supplied.' }); }
      if (la && c.sha !== la) { this.conflits++; return r(409, { message: `${path} does not match ${c.sha}` }); }
      const sha = this.sha(c.content); this.fichiers.set(path, sha); this.blobs.set(sha, c.content); this.version++;
      return r(la ? 200 : 201, { content: { sha } });
    }
    return r(404, { message: 'Not Found' });
  }
  lire(path) { const s = this.fichiers.get(path); return s ? JSON.parse(Buffer.from(this.blobs.get(s), 'base64').toString()) : null; }
  async brancher(contexte, nom) {
    await contexte.route('https://api.github.com/**', async (route) => {
      if (this.horsLigne.has(nom)) return route.abort('internetdisconnected');
      const q = route.request();
      if (this.lent) await new Promise((ok) => setTimeout(ok, this.lent));
      const x = this.repondre({ url: q.url(), methode: q.method(), entetes: q.headers(), corps: q.postData() });
      await route.fulfill({ status: x.statut, body: x.corps, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag', ...x.entetes } });
    });
  }
}
