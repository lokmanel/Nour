/* Petite Fée : garde le prochain message et l'envoie à l'heure dite (Web Push, sans intermédiaire).
   Une « boîte » = une famille. Son nom est un code impossible à deviner, tiré de la clé du carnet.
   Les textes arrivent déjà chiffrés par l'app. */
import { DurableObject } from 'cloudflare:workers';
import { envoyer, nouvellesCles } from './push.js';
import { page } from './page.js';

const MIN = 60000, JOUR = 86400000;
const BOITES = 5, TELEPHONES = 8, LOIN = 3 * JOUR;
const PUSH = /^https:\/\/(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\//;
const texte = (x, max, forme = /^[\w+/=.:-]+$/) => typeof x === 'string' && x.length > 0 && x.length <= max && forme.test(x);

export class Reveil extends DurableObject {
  /** La paire de clés du service, fabriquée une fois pour toutes. */
  async cles() {
    return (this.enMemoire ||= await this.ctx.blockConcurrencyWhile(async () => {
      let k = await this.ctx.storage.get('cles'); if (!k) { k = await nouvellesCles(); await this.ctx.storage.put('cles', k); } return k;
    }));
  }
  boites() { return this.ctx.storage.list({ prefix: 'b:' }); }
  async regler() {
    const quand = [...(await this.boites()).values()].map((b) => b.attente?.quand).filter(Boolean);
    if (quand.length) await this.ctx.storage.setAlarm(Math.min(...quand)); else await this.ctx.storage.deleteAlarm();
  }

  async demande(quoi, d) {
    if (quoi === 'cle') return { cle: (await this.cles()).publique };
    if (!texte(d?.boite, 64)) return { erreur: 400 };
    const nom = `b:${d.boite}`; let b = await this.ctx.storage.get(nom);
    if (quoi === 'abonner') {
      if (!PUSH.test(d.endpoint || '') || d.endpoint.length > 1000 || !texte(d.auth, 64) || !texte(d.p256dh, 200)) return { erreur: 400 };
      if (!b) {
        const l = [...(await this.boites())], vieille = l.filter(([, x]) => Date.now() - x.vue > 30 * JOUR).sort((x, y) => x[1].vue - y[1].vue)[0];
        if (l.length >= BOITES) { if (!vieille) return { erreur: 403 }; await this.ctx.storage.delete(vieille[0]); }
        b = { tels: [] };
      }
      for (const [n, x] of await this.boites()) if (n !== nom && x.tels.some((y) => y.endpoint === d.endpoint)) { x.tels = x.tels.filter((y) => y.endpoint !== d.endpoint); await this.ctx.storage.put(n, x); } // ce téléphone a changé de carnet
      b.tels = [...b.tels.filter((x) => x.endpoint !== d.endpoint), { endpoint: d.endpoint, auth: d.auth, p256dh: d.p256dh }].slice(-TELEPHONES);
    }
    if (!b) return quoi === 'fenetre' || quoi === 'retirer' ? { ok: false } : { erreur: 404 }; // personne n'est abonné : rien à garder
    b.vue = Date.now();
    if (quoi === 'retirer') b.tels = b.tels.filter((x) => x.endpoint !== d.endpoint);
    if (quoi === 'essai') {
      const t = b.tels.find((x) => x.endpoint === d.endpoint); if (!t || !texte(d.message, 3000)) return { erreur: 404 };
      const s = await envoyer(t, d.message, await this.cles(), this.env.ORIGINE); return s < 300 ? { ok: true } : { erreur: 502, statut: s };
    }
    if (quoi === 'fenetre') {
      // v : l'âge des notes qui ont servi au calcul. Un téléphone en retard n'écrase pas le calcul d'un téléphone à jour.
      if (!Number.isFinite(d.v) || d.v < (b.v || 0)) return { ok: false };
      b.v = Math.min(d.v, Date.now() + JOUR);
      if (!d.message) b.attente = null;
      else {
        if (!texte(d.message, 3000) || !texte(d.nom, 64) || !(d.quand > Date.now() - 5 * MIN && d.quand < Date.now() + LOIN)) return { erreur: 400 };
        b.attente = d.nom === b.sonne ? null : { quand: d.quand, nom: d.nom, message: d.message }; // cette fenêtre-là a déjà sonné
      }
    }
    if (!b.tels.length && !b.attente) await this.ctx.storage.delete(nom); else await this.ctx.storage.put(nom, b);
    await this.regler(); return { ok: true };
  }

  async alarm() {
    const cles = await this.cles(), t = Date.now();
    for (const [nom, b] of await this.boites()) {
      const a = b.attente; if (!a || a.quand > t + 500) continue;
      // Noté avant l'envoi : mieux vaut en manquer une que sonner en boucle.
      b.attente = null; b.sonne = a.nom; await this.ctx.storage.put(nom, b);
      const cibles = a.reste ? b.tels.filter((x) => a.reste.includes(x.endpoint)) : b.tels;
      const s = await Promise.all(cibles.map((x) => envoyer(x, a.message, cles, this.env.ORIGINE).catch(() => 0)));
      const partis = new Set(cibles.filter((_, i) => s[i] === 404 || s[i] === 410).map((x) => x.endpoint)); // app désinstallée
      const reste = cibles.filter((_, i) => s[i] === 0 || s[i] === 429 || s[i] >= 500).map((x) => x.endpoint), essais = (a.essais || 0) + 1;
      const c = (await this.ctx.storage.get(nom)) || b; c.tels = c.tels.filter((x) => !partis.has(x.endpoint));
      if (reste.length && essais < 5 && !c.attente) c.attente = { ...a, reste, essais, quand: Date.now() + 30000 * essais };
      await this.ctx.storage.put(nom, c);
    }
    await this.regler();
  }
}

const QUOI = { 'GET /cle': 'cle', 'POST /abonner': 'abonner', 'POST /retirer': 'retirer', 'POST /fenetre': 'fenetre', 'POST /essai': 'essai' };
export default {
  async fetch(req, env) {
    const u = new URL(req.url), quoi = QUOI[`${req.method} ${u.pathname}`];
    if (!quoi) return req.method === 'GET' && u.pathname === '/' ? page(u.origin) : new Response('Rien ici.', { status: 404 });
    const cors = { 'access-control-allow-origin': env.ORIGINE, vary: 'Origin', 'cache-control': 'no-store' };
    if (req.headers.get('origin') !== env.ORIGINE) return Response.json({ erreur: 403 }, { status: 403, headers: cors });
    let d; if (quoi !== 'cle') { const t = await req.text(); try { d = t.length < 8000 ? JSON.parse(t) : null; } catch { /* refusé plus bas */ } }
    const r = await env.REVEIL.get(env.REVEIL.idFromName('petite-fee')).demande(quoi, d);
    return Response.json(r, { status: r.erreur || 200, headers: cors });
  },
};
