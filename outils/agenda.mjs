/* ==========================================================================
   Le robot de l'agenda. GitHub le lance toutes les demi-heures (.github/workflows/agenda.yml).
   Il lit les adresses privées de vos agendas, en garde 6 semaines, chiffre le tout et dépose
   un seul fichier illisible sur la branche `agenda`. Seuls vos deux téléphones ont la clé.

   Le journal de GitHub est public : ce script n'écrit jamais ni adresse, ni titre, ni nom.
   ========================================================================== */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { lireAgenda } from '../js/ics.js';

const JOUR = 86400000, enc = new TextEncoder();
const b64 = (o) => Buffer.from(o).toString('base64');
const empreinte = async (texte) => Buffer.from(await crypto.subtle.digest('SHA-256', enc.encode(texte))).toString('hex').slice(0, 12);

export async function chiffrer(cle, contenu) {
  const brute = Buffer.from(cle, 'base64'), iv = crypto.getRandomValues(new Uint8Array(12)), clair = enc.encode(JSON.stringify(contenu));
  const aes = await crypto.subtle.importKey('raw', brute, 'AES-GCM', false, ['encrypt']);
  // Un sceau qui ne dit rien du contenu, mais qui permet de ne rien republier quand rien n'a changé.
  const mac = await crypto.subtle.importKey('raw', brute, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sceau = b64(new Uint8Array(await crypto.subtle.sign('HMAC', mac, clair)).slice(0, 12));
  return { v: 1, sceau, d: b64(Buffer.concat([iv, Buffer.from(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, clair))])) };
}
async function lire(lien) {
  const r = await fetch(lien.replace(/^webcals?:/i, 'https:'), { redirect: 'follow', signal: AbortSignal.timeout(25000) });
  if (r.status === 404 || r.status === 403 || r.status === 401) throw new Error('refuse');
  if (!r.ok) throw new Error('panne');
  return r.text();
}
/** reglage : { cle, liens: { Papa: 'https://…', … } }, copié depuis l'app. */
export async function ramasser(reglage, maintenant = Date.now(), chercher = lire) {
  const jour = Math.floor(maintenant / JOUR) * JOUR, de = jour - 8 * JOUR, a = jour + 43 * JOUR, qui = {}, liens = {}, soucis = {};
  for (const [nom, lien] of Object.entries(reglage.liens || {})) {
    liens[nom] = await empreinte(lien);
    try { qui[nom] = lireAgenda(await chercher(lien), de, a); } catch (e) { soucis[nom] = ['refuse', 'format'].includes(e.message) ? e.message : 'panne'; }
  }
  return { qui, liens, soucis };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , avant, apres] = process.argv, secret = (process.env.AGENDA || '').trim();
  if (!secret) { console.log('Aucun agenda relié : rien à faire.'); process.exit(0); }
  let reglage; try { reglage = JSON.parse(Buffer.from(secret.replace(/^AGENDA-/, ''), 'base64').toString()); } catch { /* illisible */ }
  if (!reglage?.cle || Buffer.from(reglage.cle, 'base64').length !== 32) { console.log('Le secret AGENDA est illisible : le recopier depuis l’app.'); process.exit(0); }
  const contenu = await ramasser(reglage), panne = Object.values(contenu.soucis).includes('panne');
  // Une panne passagère ne doit pas vider l'agenda : on garde l'ancien fichier et on réessaie au prochain passage.
  if (panne) { console.log('Un agenda n’a pas répondu. Nouvel essai au prochain passage.'); process.exit(0); }
  const neuf = await chiffrer(reglage.cle, contenu);
  let vieux = null; try { vieux = JSON.parse(await readFile(avant, 'utf8')); } catch { /* premier passage */ }
  if (vieux?.sceau === neuf.sceau) { console.log('Rien de nouveau.'); process.exit(0); }
  await writeFile(apres, JSON.stringify(neuf)); console.log('Agenda mis à jour.');
}
