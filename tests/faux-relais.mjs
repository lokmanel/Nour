/* Un relais Nostr de poche : garde le dernier événement par clé et par étiquette, sert et diffuse. Remplace les vrais relais dans les tests. */
import { createHash } from 'node:crypto';
import { schnorr } from '../js/tiers/secp256k1.js';
const oct = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
export class FauxRelais {
  constructor() { this.evs = new Map(); this.abonnes = new Set(); this.horsLigne = new Set(); this.enPanne = new Set(); this.recus = 0; this.refus = []; this.page = 500; }
  /** Branche un contexte de navigateur : toute WebSocket sortante arrive ici. */
  brancher(contexte, nom) {
    return contexte.routeWebSocket(/^wss:/, (ws) => {
      const url = ws.url();
      if (this.horsLigne.has(nom) || this.enPanne.has(url)) return ws.close();
      const moi = { nom, url, filtres: new Map(), dire: (m) => { try { ws.send(JSON.stringify(m)); } catch { /* parti */ } }, fermer: () => ws.close() };
      this.abonnes.add(moi); ws.onClose(() => this.abonnes.delete(moi));
      ws.onMessage((m) => { if (!this.horsLigne.has(nom)) this.lire(moi, JSON.parse(m)); });
    });
  }
  couper(nom) { this.horsLigne.add(nom); for (const a of [...this.abonnes]) if (a.nom === nom) { this.abonnes.delete(a); a.fermer(); } }
  rendre(nom) { this.horsLigne.delete(nom); }
  passe(f, e) { return (!f.kinds || f.kinds.includes(e.kind)) && (!f.authors || f.authors.includes(e.pubkey)) && !(f.since > e.created_at) && !(f.until < e.created_at); }
  du(url) { if (!this.evs.has(url)) this.evs.set(url, new Map()); return this.evs.get(url); }
  async lire(qui, [type, a, f]) {
    if (type === 'CLOSE') return qui.filtres.delete(a);
    if (type === 'REQ') {
      qui.filtres.set(a, f);
      [...this.du(qui.url).values()].filter((e) => this.passe(f, e)).sort((x, y) => y.created_at - x.created_at).slice(0, Math.min(f.limit, this.page)).forEach((e) => qui.dire(['EVENT', a, e]));
      return qui.dire(['EOSE', a]);
    }
    const id = createHash('sha256').update(JSON.stringify([0, a.pubkey, a.created_at, a.kind, a.tags, a.content])).digest('hex');
    const bon = id === a.id && (await schnorr.verifyAsync(oct(a.sig), oct(a.id), oct(a.pubkey)));
    if (!bon || JSON.stringify(a).length > 65000) { this.refus.push(a.id); return qui.dire(['OK', a.id, false, 'invalid']); }
    this.recus++;
    const cle = `${a.pubkey}:${a.kind}:${a.tags[0][1]}`, avant = this.du(qui.url).get(cle);
    if (avant && avant.created_at >= a.created_at) return qui.dire(['OK', a.id, avant.id === a.id, avant.id === a.id ? 'duplicate:' : 'replaced: have newer event']);
    this.du(qui.url).set(cle, a); qui.dire(['OK', a.id, true, '']);
    for (const x of this.abonnes) if (x.url === qui.url && !this.horsLigne.has(x.nom)) for (const [nom, g] of x.filtres) if (this.passe(g, a)) x.dire(['EVENT', nom, a]);
  }
  tout() { return JSON.stringify([...this.evs.values()].map((m) => [...m.values()])); }
}
