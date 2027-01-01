/* ==========================================================================
   L'agenda des parents, posé sur la journée de bébé.
   1. habitudes()   : ses tranches, à l'heure où elles tombent d'habitude (7 derniers jours notés) ;
   2. duJour(k)     : ce que chaque parent a ce jour-là (créneaux de l'app, rendez-vous de santé, Google Agenda) ;
   3. proposer(...) : une semaine qui range le sport et le travail dans ses dodos ;
   4. Google Agenda : des liens pour y ajouter un créneau ou l'ouvrir, et la lecture de ce que dépose le robot.

   Ces heures n'existent qu'ici. L'accueil, lui, ne montre toujours que ce qui s'est passé.
   Les heures d'une journée se comptent en minutes depuis minuit. Comme partout dans l'app, une journée va de 7 h à 7 h
   (réglage `debut`) : 2 h du matin, dans la nuit de vendredi à samedi, c'est 26 h le vendredi. Voir pageDu().
   ========================================================================== */
import * as store from './store.js';
import { profil, jourActuel, derniersJours } from './commun.js';
import { prevues, journeeEnTranches } from './tranches.js';
import { cle, deCle, decaleCle, deux, MIN } from './age.js';
import { RDV } from './contenu.js';

export const QUOI = {
  sport: { nom: 'Sport', ico: 'sport', dure: 90, jours: [1, 2, 3, 4, 5, 6, 7] },
  travail: { nom: 'Travail', ico: 'travail', dure: 120, jours: [1, 2, 3, 4, 5] },
  moi: { nom: 'Pour soi', ico: 'coeur', dure: 60, jours: [1, 2, 3, 4, 5, 6, 7] },
  deux: { nom: 'À deux', ico: 'coeur', dure: 60, jours: [1, 2, 3, 4, 5, 6, 7] },
  rdv: { nom: 'Rendez-vous', ico: 'calendrier', dure: 60 },
  autre: { nom: 'Autre', ico: 'etoile', dure: 60 },
};
const PLEIN = 1440, ENSEMBLE = 'deux';
/** L'heure où une journée commence, en minutes. */
export const aube = () => (profil().debut ?? 7) * 60;
export const jourSemaine = (k) => ((deCle(k).getDay() + 6) % 7) + 1; // lundi = 1
export const lundiDe = (k) => decaleCle(k, 1 - jourSemaine(k));
export const ecrit = (m) => `${deux(Math.floor((m % PLEIN) / 60))}:${deux(m % 60)}`;
export const lu = (t) => { const [h, m] = (t || '').split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null; };
export const heure = (m) => { m = Math.round(m) % PLEIN; return `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${deux(m % 60)}` : ''}`; };
export const long = (m) => (m < 60 ? `${Math.round(m)}\u00a0min` : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${deux(Math.round(m % 60))}` : ''}`);

/** Les deux parents. Le premier est Papa, sinon celui qui tient ce téléphone. */
export function parents() {
  const l = [...new Set([store.moi(), ...store.toutes((f) => f.id.startsWith('tel-') && f.nom).map((f) => f.nom)])].filter(Boolean);
  for (const x of ['Papa', 'Maman']) if (l.length < 2 && !l.includes(x)) l.push(x);
  return l.slice(0, 2).sort((a, b) => (b === 'Papa') - (a === 'Papa'));
}
export const moi = () => store.moi() || parents()[0];
export const lAutre = (qui = moi()) => parents().find((x) => x !== qui);

/* --- 1. Ses habitudes ------------------------------------------------------------ */
const milieu = (l) => { const t = [...l].sort((a, b) => a - b), n = t.length; return n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2; };
const a5 = (m) => Math.round(m / 5) * 5;
/** { jours, moments: [{ i, nom, de, dodo, fin }] } : elle se réveille à `de`, se rendort à `dodo`, jusqu'à `fin`. Peut dépasser minuit. */
export function habitudes() {
  const auj = jourActuel(), plan = prevues(auj), minuit = (k) => +new Date(deCle(k).setHours(0, 0, 0, 0)), vus = plan.map(() => ({ de: [], eveil: [] }));
  let jours = 0;
  for (const k of derniersJours(8, auj).slice(0, 7)) {
    if (profil().naissance && k < profil().naissance) continue;
    let n = 0;
    for (const { reel: r, prevu: p } of journeeEnTranches(k).lignes) {
      const i = r && !r.attente && p ? plan.findIndex((x) => x.cle === p.cle) : -1; if (i < 0) continue;
      n++; vus[i].de.push((r.reveil - minuit(k)) / MIN);
      if (r.dodos.length) vus[i].eveil.push(Math.max(0, r.dodos[0].de - r.reveil) / MIN);
    }
    if (n >= 3) jours++;
  }
  const appris = jours >= 2, zero = minuit(auj);
  const m = plan.map((p, i) => ({
    i, nom: p.nom,
    de: a5(appris && vus[i].de.length >= 2 ? milieu(vus[i].de) : (p.milieu - zero) / MIN),
    eveil: Math.max(15, a5(appris && vus[i].eveil.length >= 2 ? milieu(vus[i].eveil) : p.eveil ? (p.eveil[0] + p.eveil[1]) / 2 : 60)),
  }));
  // Un moment mal connu ne doit pas passer devant son voisin.
  m.forEach((x, i) => { if (i) x.de = Math.max(x.de, m[i - 1].de + 30); });
  const moments = m.map((x, i) => { const fin = m[i + 1]?.de ?? m[0].de + PLEIN; return { i, nom: x.nom, de: x.de, dodo: Math.min(x.de + x.eveil, fin - 10), fin: Math.max(fin, x.de + 20) }; });
  return { jours: appris ? jours : 0, moments };
}
/** Les mêmes, découpées pour 24 heures à partir de `zero` (minuit, sauf sur la page de l'agenda). */
export function morceaux(moments, zero = 0) {
  const r = [], poser = (x, sorte, de, a) => { for (const d of [PLEIN, 0, -PLEIN]) { const u = Math.max(zero, de + d), v = Math.min(zero + PLEIN, a + d); if (v > u) r.push({ i: x.i, nom: x.nom, sorte, de: u, a: v, suite: de + d < zero }); } };
  for (const x of moments) { poser(x, 'eveil', x.de, x.dodo); poser(x, 'dodo', x.dodo, x.fin); }
  return r.sort((a, b) => a.de - b.de);
}
const commun = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
/** Où tombe un créneau dans sa journée, en une phrase. */
export function ouCa(de, a, moments) {
  const l = morceaux(moments).filter((x) => commun(de, a, x.de, x.a) >= 5), dort = l.filter((x) => x.sorte === 'dodo').reduce((n, x) => n + commun(de, a, x.de, x.a), 0);
  if (!l.length || a <= de) return '';
  const noms = [...new Set(l.map((x) => x.nom))], lieu = noms.length > 1 ? `entre ${noms[0]} et ${noms.at(-1)}` : noms[0];
  if (dort >= a - de - 10) return `Pendant son dodo (${lieu})`;
  return dort < 10 ? `Pendant son éveil (${lieu})` : `${noms.length > 1 ? `Entre ${noms[0]} et ${noms.at(-1)}` : noms[0]} : elle dort ${long(dort)} sur ${long(a - de)}`;
}

/* --- 2. Une journée des parents ------------------------------------------------------ */
export const creneaux = () => store.toutes((f) => f.id.startsWith('agd-') && f.quoi);
/* Un créneau envoyé dans Google porte « (agd-identifiant, sport, à deux) » dans sa description : on le reconnaît au retour. */
const SIGNE = /\s*Ajouté depuis Petite Fée \((agd-[a-z0-9]+), ([a-z]+)(, à deux)?\)\s*/;
const marque = (e) => { const m = SIGNE.exec(e.mot || ''); return m && { id: m[1], quoi: m[2], deux: !!m[3] }; };
const tombe = (f, k) => !f.sauf?.includes(k) && (f.le ? f.le === k : !!f.jours?.includes(jourSemaine(k)));
const nomDe = (f) => f.nom || QUOI[f.quoi]?.nom || 'Créneau';

/** { entiers, items } du jour k. item : { cle, qui, quoi, nom, de, a, source, fiche?, google?, lieu, mot } */
export function duJour(k) {
  const items = [], entiers = [], g = google(), minuit = +new Date(deCle(k).setHours(0, 0, 0, 0)), demain = +new Date(deCle(decaleCle(k, 1)).setHours(0, 0, 0, 0));
  const min = (t) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
  for (const [qui, l] of Object.entries(g.qui)) {
    l.forEach((e, n) => {
      const m = marque(e), mot = (e.mot || '').replace(SIGNE, '').replace(/<br\s*\/?>|<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
      const x = { cle: `g-${qui}-${n}`, qui: m?.deux ? ENSEMBLE : qui, quoi: QUOI[m?.quoi] ? m.quoi : 'google', nom: e.titre, lieu: e.lieu, mot, source: 'google', google: e };
      if (e.le) { if (e.le <= k && k < e.au) entiers.push(x); } else if (e.t < demain && Math.max(e.fin, e.t + 1) > minuit) items.push({ ...x, de: e.t < minuit ? 0 : min(e.t), a: e.fin >= demain ? PLEIN : Math.max(min(e.fin), e.t < minuit ? 0 : min(e.t) + 15) });
    });
  }
  for (const f of creneaux()) {
    const x = { cle: f.id, qui: f.qui, quoi: f.quoi, nom: nomDe(f), mot: f.mot || '', source: 'app', fiche: f }, nuit = f.a <= f.de;
    if (tombe(f, k)) items.push({ ...x, de: f.de, a: nuit ? PLEIN : f.a });
    if (nuit && f.a > 0 && tombe(f, decaleCle(k, -1))) items.push({ ...x, de: 0, a: f.a });
  }
  for (const r of RDV) { const f = store.lireFiche(`rdv-${r.id}`); if (f?.quand?.slice(0, 10) === k && f.quand.length > 10) { const de = lu(f.quand.slice(11, 16)); items.push({ cle: `rdv-${r.id}`, qui: ENSEMBLE, quoi: 'rdv', nom: r.titre, mot: '', source: 'sante', de, a: Math.min(PLEIN, de + 45) }); } }
  return { entiers, items: items.sort((a, b) => a.de - b.de || b.a - a.a) };
}
/** La journée k telle qu'on la vit, de 7 h à 7 h : la nuit qui suit vient du lendemain. `k` d'un item : son jour au calendrier. `suite` : commencé avant 7 h. */
export function pageDu(k) {
  const z = aube(), dem = decaleCle(k, 1), { items, entiers } = duJour(k);
  return { entiers, items: [
    ...items.filter((x) => x.a > z).map((x) => ({ ...x, k, debut: x.de, suite: x.de < z, de: Math.max(x.de, z) })),
    ...duJour(dem).items.filter((x) => x.de < z).map((x) => ({ ...x, k: dem, debut: x.de, de: x.de + PLEIN, a: Math.min(x.a, z) + PLEIN })),
  ] };
}
export const aLui = (x, qui) => x.qui === qui || x.qui === ENSEMBLE;
/** Les moments où les deux parents sont pris chacun de leur côté. */
export function tousPris(items) {
  const [p, q] = parents(), r = [];
  for (const x of items.filter((y) => y.qui === p)) for (const y of items.filter((z) => z.qui === q)) { const de = Math.max(x.de, y.de), a = Math.min(x.a, y.a); if (a - de >= 10) r.push({ de, a }); }
  r.sort((x, y) => x.de - y.de);
  return r.reduce((l, x) => { const d = l.at(-1); if (d && x.de <= d.a) d.a = Math.max(d.a, x.a); else l.push({ ...x }); return l; }, []);
}
/** Le total de la semaine d'un parent : { sport: { fois, min }, … } */
export function semaine(lundi, qui) {
  const r = {};
  for (let i = 0; i < 7; i++) for (const x of pageDu(decaleCle(lundi, i)).items) if (aLui(x, qui)) { const c = (r[x.quoi] ||= { fois: 0, min: 0 }); if (!x.suite) c.fois++; c.min += x.a - x.de; }
  return r;
}

/* --- 3. Une semaine qui suit ses dodos ------------------------------------------------- */
const haut5 = (m) => Math.ceil(m / 5) * 5, bas5 = (m) => Math.floor(m / 5) * 5;
const SOIR = 18 * 60 + 45;
/** voulu : { qui, sport (minutes porte à porte, 0 = aucun), quand: 'tot' | 'sieste' | 'soir', heures (travail par semaine), jours }. Rend les créneaux proposés, sans rien enregistrer. */
export function proposer(moments, voulu) {
  const { qui, sport, quand = 'tot', heures, jours } = voulu, TOT = aube(), autre = lAutre(qui), tous = [1, 2, 3, 4, 5, 6, 7], r = [];
  const l = morceaux(moments), dodos = l.filter((x) => x.sorte === 'dodo'), eveils = l.filter((x) => x.sorte === 'eveil'), reveil = moments[0].de % PLEIN;
  // Le sport : il lui faut un seul dodo assez long, sinon l'autre parent prend le relais.
  let s = null;
  if (sport) {
    const loge = (x, tot) => { const de = haut5(Math.max(x.de + 10, tot)); return x.a - 5 - de >= sport ? { de, fin: x.a - 5 } : null; };
    if (quand === 'tot') {
      const x = dodos.filter((d) => d.a <= reveil + 5 && d.a > TOT).map((d) => loge(d, TOT)).filter(Boolean).at(-1), de = x?.de ?? TOT; // dès le début de la journée, même si elle se réveille en route
      s = { de, a: de + sport };
    } else if (quand === 'sieste') { const x = dodos.filter((d) => d.de >= reveil && d.de < SOIR).map((d) => loge(d, TOT)).find(Boolean), de = x?.de ?? Math.max(TOT, haut5(moments[0].dodo % PLEIN)); s = { de, a: de + sport }; } else {
      const x = dodos.filter((d) => d.de >= 16 * 60 && d.de < 20 * 60).map((d) => loge(d, 17 * 60)).find(Boolean), de = x?.de ?? 18 * 60; s = { de, a: de + sport };
    }
    r.push({ quoi: 'sport', qui, de: s.de, a: s.a, jours: tous });
  }
  // Le travail : ses dodos de la journée d'abord, puis on déborde un peu si l'objectif le demande.
  const but = jours?.length ? Math.round((heures * 60) / jours.length) : 0;
  let t = [];
  if (but) {
    t = dodos.map((x) => ({ de: haut5(Math.max(x.de + 10, TOT)), a: bas5(Math.min(x.a - 5, SOIR)), base: x })).flatMap((x) => (s && commun(x.de, x.a, s.de, s.a) ? [{ ...x, a: s.de - 15 }, { ...x, de: s.a + 30 }] : [x])).filter((x) => x.a - x.de >= 45);
    let n = t.reduce((m, x) => m + x.a - x.de, 0);
    while (n > but + 15 && t.length) { const x = t.at(-1), trop = Math.min(n - but, x.a - x.de); if (x.a - x.de - trop < 45) { t.pop(); n -= x.a - x.de; if (n < but - 20) { const y = Math.max(45, but - n); t.push({ ...x, a: x.de + bas5(y) }); n += bas5(y); break; } } else { x.a -= bas5(trop); n -= bas5(trop); break; } }
    const libre = (de, a) => !(s && commun(de, a, s.de - 15, s.a + 30)) && !t.some((x) => commun(de, a, x.de, x.a));
    const pousser = (x, sens, borne) => { while (but - n >= 20) { const de = sens > 0 ? x.a : x.de - 5, a = de + 5; if (sens > 0 ? a > borne : de < borne) break; if (!libre(de, a)) break; if (sens > 0) x.a = a; else x.de = de; n += 5; } };
    const jourJ = () => t.filter((x) => x.de >= reveil);
    if (but - n >= 20 && !jourJ().length) { const de = Math.max(TOT, haut5(reveil + 60)); if (libre(de, de + 45)) { t.push({ de, a: de + 45 }); n += 45; } }
    if (jourJ().length) { pousser(jourJ().at(-1), 1, 18 * 60 + 15); pousser(jourJ()[0], -1, Math.max(TOT, reveil + 45)); pousser(jourJ()[0], 1, 18 * 60 + 15); }
    t = t.sort((x, y) => x.de - y.de).reduce((m, x) => { const d = m.at(-1); if (d && x.de - d.a < 10) d.a = Math.max(d.a, x.a); else m.push({ ...x }); return m; }, []);
    const fond = Math.max(...t.map((x) => x.a - x.de)), i0 = t.findIndex((x) => x.a - x.de === fond); // le plus long pour ce qui demande de la tête
    t.forEach((x, i) => r.push({ quoi: 'travail', qui, nom: t.length > 1 ? (i === i0 ? 'Travail de fond' : 'Clients et admin') : undefined, de: x.de, a: x.a, jours: [...jours] }));
  }
  // Une vraie heure pour l'autre parent, chaque jour, pendant un éveil.
  const pris = [s, ...t].filter(Boolean), e = eveils.filter((x) => x.de >= 11 * 60 + 30 && x.de <= 20 * 60).map((x) => { const de = haut5(Math.max(x.de + 5, ...pris.filter((p) => commun(x.de, x.a, p.de, p.a)).map((p) => p.a + 5))); return { de, a: bas5(Math.min(de + 60, x.a)) }; }).filter((x) => x.a - x.de >= 45 && !pris.some((p) => commun(x.de, x.a, p.de, p.a)));
  const sien = e.filter((x) => x.de < 19 * 60).at(-1) || e[0];
  if (sien && autre) r.push({ quoi: 'moi', qui: autre, de: sien.de, a: sien.a, jours: tous });
  // Une fois couchée, une heure à deux.
  const nuit = moments.find((x) => x.dodo >= 19 * 60 + 30 && x.dodo <= 22 * 60 + 45 && x.fin - x.dodo >= 120);
  if (nuit) { const de = haut5(nuit.dodo + 10); if (!pris.some((p) => commun(de, de + 60, p.de, p.a))) r.push({ quoi: 'deux', qui: ENSEMBLE, de, a: de + 60, jours: tous }); }
  return r.sort((x, y) => x.de - y.de);
}
export const nouveauCreneau = () => `agd-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
/** Ce qu'un créneau proposé croise déjà cette semaine, hors ancienne proposition. `meme` : c'est la même activité. */
export function croise(x, qui, lundi = lundiDe(cle(new Date()))) {
  for (const j of x.jours) { const k = decaleCle(lundi, j - 1); for (const y of duJour(k).items) if (!(y.source === 'app' && y.fiche.prop === qui) && (aLui(y, x.qui) || x.qui === ENSEMBLE) && commun(x.de, x.a, y.de, y.a) >= 10) return { nom: y.nom, k, meme: y.quoi === x.quoi }; }
  return null;
}
/** Remplace la proposition d'avant par la nouvelle. Ce que vous avez ajouté vous-mêmes ne bouge pas. */
export function adopter(l, qui) {
  const avant = creneaux().filter((f) => f.prop === qui);
  avant.forEach((f) => store.supprimer(f.id));
  const neufs = l.map((x) => store.poser(nouveauCreneau(), { ...x, prop: qui }));
  return () => { neufs.forEach((f) => store.supprimer(f.id)); avant.forEach((f) => store.restaurer(f)); };
}

/* --- 4. Google Agenda --------------------------------------------------------------------- */
const compact = (k, m) => `${k.replace(/-/g, '')}T${deux(Math.floor(m / 60))}${deux(m % 60)}00`;
const CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
/** Le lien qui ouvre Google Agenda avec ce créneau déjà rempli, répétition comprise. Rien n'est ajouté avant « Enregistrer ». */
export function versGoogle(f, k = jourActuel()) {
  let j = f.le || k; if (!f.le) for (let i = 0; i < 7 && !f.jours.includes(jourSemaine(j)); i++) j = decaleCle(j, 1);
  const p = new URLSearchParams({ action: 'TEMPLATE', text: nomDe(f), dates: `${compact(j, f.de)}/${f.a === PLEIN || f.a <= f.de ? compact(decaleCle(j, 1), f.a % PLEIN) : compact(j, f.a)}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone, details: `${f.mot ? `${f.mot}\n\n` : ''}Ajouté depuis Petite Fée (${f.id}, ${f.quoi}${f.qui === ENSEMBLE ? ', à deux' : ''})` });
  if (!f.le) p.set('recur', f.jours.length === 7 ? 'RRULE:FREQ=DAILY' : `RRULE:FREQ=WEEKLY;BYDAY=${[...f.jours].sort().map((x) => CODES[x - 1]).join(',')}`);
  return `https://calendar.google.com/calendar/render?${p}`;
}
export const googleJour = (k) => { const [a, m, j] = k.split('-').map(Number); return `https://calendar.google.com/calendar/r/day/${a}/${m}/${j}`; };

/** L'adresse privée d'un agenda Google, nettoyée. Vide si ce n'en est pas une. */
export function lireAdresse(t) { const m = /(?:https|webcals?):\/\/[^\s"'<>]+/i.exec(t || ''); if (!m) return ''; try { const u = new URL(m[0].replace(/^webcals?:/i, 'https:')); return /\.ics$/i.test(u.pathname) || /\/published\//.test(u.pathname) ? u.href : ''; } catch { return ''; } }
export const publique = (lien) => /\/public\/[^/]+\.ics$/i.test(lien);
export const adresse = (qui) => store.reglage(`agenda-lien-${qui}`, '');
export const relier = (qui, lien) => { if (!store.reglage('agenda-cle')) store.regler('agenda-cle', btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))); if (lien) store.regler(`agenda-lien-${qui}`, lien); else store.supprimer(`agenda-lien-${qui}`); };
/** Ce que le robot doit savoir, en un seul morceau à coller dans GitHub. */
export function pourLeRobot() {
  const liens = {}; for (const q of parents()) if (adresse(q)) liens[q] = adresse(q);
  return `AGENDA-${btoa(unescape(encodeURIComponent(JSON.stringify({ cle: store.reglage('agenda-cle'), liens }))))}`;
}
/** « proprietaire/depot » quand l'app est en ligne sur GitHub Pages. */
export const depot = () => { const m = /^([\w-]+)\.github\.io$/.exec(globalThis.location?.hostname || ''); return m ? `${m[1]}/${location.pathname.split('/')[1]}` : ''; };

let recu = { qui: {}, liens: {}, soucis: {} }, sceau = '', le = 0, enRoute = null;
const ecouteurs = new Set();
export const surAgenda = (fn) => ecouteurs.add(fn);
/** Les événements reçus, pour les seuls agendas encore reliés : « Retirer » les fait disparaître tout de suite. */
export const google = () => ({ ...recu, qui: Object.fromEntries(Object.entries(recu.qui).filter(([q]) => adresse(q))) });
const garder = (x, s) => { recu = { qui: {}, liens: {}, soucis: {}, ...x }; sceau = s; ecouteurs.forEach((fn) => fn()); };
const empreinte = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
/** Où en est le lien d'un parent : 'aucun', 'attente' (le robot n'a pas encore cette adresse), 'refuse', 'format' ou 'ok'. */
export async function etatDe(qui) {
  const l = adresse(qui); if (!l) return 'aucun';
  if (recu.liens[qui] !== await empreinte(l)) return 'attente';
  return recu.soucis[qui] || 'ok';
}
export async function dechiffrer(cle64, f) {
  const o = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), brut = o(f.d), aes = await crypto.subtle.importKey('raw', o(cle64), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: brut.slice(0, 12) }, aes, brut.slice(12))));
}
/** Va chercher l'agenda déposé par le robot. Au plus une fois toutes les 3 minutes, sauf si on insiste. */
export function rafraichir(force) {
  const k = store.reglage('agenda-cle');
  if (!k || enRoute || (!force && Date.now() - le < 180000)) return enRoute || Promise.resolve();
  le = Date.now();
  enRoute = (async () => {
    try {
      if (!sceau) { const g = await store.etat.lire('agenda'); if (g?.cle === k) garder(g.recu, g.sceau); }
      const d = depot(), r = await fetch(d ? `https://raw.githubusercontent.com/${d}/agenda/agenda.json` : 'agenda.json', { cache: 'no-cache' });
      if (!r.ok) return; // le robot n'est pas encore passé
      const f = await r.json(); if (f.sceau === sceau) return;
      const x = await dechiffrer(k, f);
      // Arrivé dans Google Agenda, un créneau y vit : l'app lâche sa copie, sinon il serait là deux fois.
      for (const e of Object.values(x.qui).flat()) { const m = marque(e); if (m && store.lireFiche(m.id)) store.supprimer(m.id); }
      garder(x, f.sceau); store.etat.ecrire('agenda', { cle: k, sceau: f.sceau, recu: x });
    } catch { /* hors ligne, ou fichier fait avec une ancienne clé : on garde ce qu'on a */ } finally { enRoute = null; }
  })();
  return enRoute;
}
