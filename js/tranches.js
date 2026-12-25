/* ==========================================================================
   La journée en tranches : un repas, un temps d'éveil, une couche, un dodo.
   Ce fichier fait trois choses :
   1. prevues(jour)  : les moments de sa journée (Réveil, Fin de matinée…). Leurs heures et leurs
      durées ne s'affichent jamais : elles évitent seulement un nom absurde (Coucher à midi) et proposent une heure ;
   2. reelles(...)   : ce que vous avez noté, découpé en tranches ;
   3. journeeEnTranches(jour) : chaque tranche avec le nom de son moment, dans l'ordre de la journée.

   Une note se range à son heure, sauf si vous l'avez mise dans une tranche précise. Elle garde alors `dans` :
   - « 2026-11-03:Nuit » : le moment d'une journée, même si rien n'y était encore noté ;
   - « =identifiant »    : la tranche où se trouve cette autre note.
   ========================================================================== */
import * as store from './store.js';
import { profil, jourActuel } from './commun.js';
import { age, deCle, decaleCle, journee, debutJournee, finJournee, MIN, HEURE } from './age.js';
import { etapeDe } from './contenu.js';

const MEME_REPAS = 75 * MIN; // un complément dans l'heure qui suit reste dans la même tranche

export const etapeDuJour = (k) => etapeDe(age(profil().naissance, deCle(k)).mois);
const quantites = (e) => (e.lait.ml.match(/\d+/g) || []).map(Number);

/* --- 1. Ce qui est prévu --------------------------------------------------- */
const versHeures = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };
export const planPerso = (e) => store.reglage(`plan-${e.de}`, null);

/** Le plan d'une étape, sous la même forme qu'il soit d'origine ou adapté par les parents. */
export function planDe(e) {
  const perso = planPerso(e), ml = quantites(e);
  if (!perso) return e.plan.map(([nom, de, a, quoi, eveil, dodo, mot]) => ({ nom, de, a, quoi, eveil, dodo, mot, ml }));
  return perso.map((t) => {
    const h = versHeures(t.h), d = e.plan.find(([nom]) => nom === t.nom);
    return { nom: t.nom, de: h - 0.5, a: h + 0.5, quoi: t.quoi || 'bib', ml: t.ml ? [t.ml, t.ml] : ml, eveil: t.eveil ? [Math.max(5, t.eveil - 15), t.eveil + 15] : null, dodo: t.dodo ? [Math.max(10, t.dodo - 30), t.dodo + 30] : null, mot: d?.[6] || '' };
  });
}
export function prevues(k) {
  const { debut } = profil(), a = debutJournee(k, debut), b = finJournee(k, debut);
  const minuit = +new Date(deCle(k).setHours(0, 0, 0, 0)), vus = {};
  return planDe(etapeDuJour(k)).map((p) => {
    const fois = (vus[p.nom] = (vus[p.nom] || 0) + 1);
    const large = ((p.a - p.de + 24) % 24) * HEURE; // une plage peut passer minuit
    let de = minuit + p.de * HEURE;
    while (de + large / 2 < a) de += 24 * HEURE;
    while (de + large / 2 >= b) de -= 24 * HEURE;
    return { ...p, cle: fois > 1 ? `${p.nom}~${fois}` : p.nom, de, a: de + large, milieu: de + large / 2 };
  }).sort((x, y) => x.milieu - y.milieu);
}

/** Chaque place garde son moment de la journée ; une tranche ajoutée prend le milieu entre ses voisines. */
export function placer(moments) {
  const connus = moments.filter((x) => x !== null).sort((a, b) => a - b); let n = 0;
  const l = moments.map((x) => (x === null ? null : connus[n++]));
  return l.map((x, i) => {
    if (x !== null) return x;
    let a = i, b = i; while (a >= 0 && l[a] === null) a--; while (b < l.length && l[b] === null) b++;
    const de = a < 0 ? 0 : l[a], vers = b === l.length ? 1439 : l[b];
    return Math.round(de + ((vers - de) * (i - a)) / (b - a));
  });
}

/* --- 2. Ce qui s'est passé --------------------------------------------------- */
const estMoment = (d) => !!d && d[0] !== '=';
/** Où vous avez rangé cette note, en suivant « avec cette autre note » jusqu'au bout. Vide : à son heure. */
function dansDe(e) {
  let d = e.dans || '';
  for (let n = 0; d[0] === '=' && n < 6; n++) { const x = store.lireFiche(d.slice(1)); if (!x) return ''; if (!x.dans) break; d = x.dans; }
  return d;
}
const rang = (p) => (p.marque ? 0 : p.repas ? 1 : p.couche ? 2 : 3);
const parHeure = (a, b) => a.t - b.t;

export function reelles(deb, fin, maintenant = Date.now(), eveilMax = 90) {
  const tous = store.evenements().filter((e) => e.t >= deb && e.t < fin);
  const brut = tous.filter((e) => e.k === 'dodo');
  // Les noms donnés par les parents. `pour` : la note nommée. `plus` : une tranche qu'ils ont créée eux-mêmes.
  const noms = new Map(), creees = [];
  for (const m of tous) if (m.k === 'tranche') { if (m.pour && store.lireFiche(m.pour)) noms.set(m.pour, m); else if (m.plus) creees.push(m); }
  const change = (e) => e.k === 'couche' && estMoment(dansDe(e)); // une couche mise dans un moment vide suffit à l'ouvrir
  const pts = [
    ...creees.map((m) => ({ t: m.t, e: m, marque: m })),
    ...tous.filter((e) => e.k === 'bib' || e.k === 'repas').map((e) => ({ t: e.t, e, repas: e })),
    ...tous.filter(change).map((e) => ({ t: e.t, e, couche: e })),
    ...brut.map((e, i) => {
      const encours = !e.fin && !brut[i + 1] && maintenant - e.t < 16 * HEURE;
      return { t: e.t, e, dodo: { e, de: e.t, vers: e.fin || (encours ? Math.max(e.t, maintenant) : brut[i + 1]?.t ?? e.t), encours } };
    }),
  ].sort((x, y) => x.t - y.t || rang(x) - rang(y));

  const r = []; let c = null;
  const limite = (eveilMax + 60) * MIN; // au-delà, on ne devine plus l'heure du réveil
  const ouvre = (debut) => { c = { debut, repas: [], dodos: [], couches: [], autres: [], cles: new Set() }; r.push(c); };
  const avec = (cle) => r.find((t) => t.cles.has(cle));
  /** Son dernier dodo, si rien n'a été mangé depuis. `meme` : les parents comptent l'éveil qui suit dans la même tranche. */
  const dernierDodo = (t) => { const d = t?.dodos.at(-1), b = t?.repas.at(-1); return d && !(d.e.meme && d.e.fin) && !(b && b.t >= d.vers) ? d : null; };
  for (const p of pts) {
    const marque = p.marque || noms.get(p.e.id), choisie = dansDe(p.e), miennes = [`=${p.e.id}`, ...(marque ? [`=${marque.id}`] : [])];
    const la = choisie ? avec(choisie) : miennes.map(avec).find(Boolean), forcee = !!choisie && !la;
    let cible = la || c;
    if (!la) {
      const d = dernierDodo(c), avant = c?.repas.at(-1), reveil = d && (p.t - d.vers <= limite ? d.vers : p.t);
      const loin = !!c && (p.repas && avant ? p.t - avant.t >= MEME_REPAS : p.t - c.debut > limite);
      if (!c) ouvre(p.t);
      else if (p.dodo && !forcee) { /* le dodo termine la tranche en cours */ }
      else if (d && p.t < d.vers && !d.encours && d.vers - p.t < MEME_REPAS) { // biberon noté juste avant le réveil : elle ne l'a pas bu en dormant, son éveil commence ici
        ouvre(p.t); c.leve = d.vers; c.issu = d.e;
      } else if (d && p.t < d.vers) { // nourrie ou changée en dormant : le dodo se partage entre les deux tranches
        const reste = { ...d, de: p.t, suite: true };
        d.vers = p.t; d.encours = false; ouvre(p.t); c.dodos.push(reste);
      } else if (d) { ouvre(reveil); if (reveil === d.vers) c.issu = d.e; }
      else if (marque?.plus || forcee || (p.repas && loin)) { ouvre(p.t); c.coupe = !!marque?.plus || !loin; }
      cible = c;
    }
    [choisie, ...miennes].forEach((x) => x && cible.cles.add(x));
    cible.marque ||= marque;
    if (choisie[0] === '=') cible.repere = store.lireFiche(choisie.slice(1)).t; // elle garde l'heure de la note qu'on a rejointe
    if (Number.isFinite(p.e.leve) && !cible.issu) { // l'heure du réveil donnée par les parents, quand aucun dodo ne la dit
      if (p.e.leve < cible.debut) cible.debut = Math.max(p.e.leve, r[r.indexOf(cible) - 1]?.debut + 1 || 0); else cible.leve = p.e.leve;
    }
    if (p.repas) cible.repas.push(p.repas); else if (p.couche) cible.couches.push(p.couche); else if (p.dodo) cible.dodos.push(p.dodo);
  }
  // Réveillée et pas encore nourrie : la tranche suivante a déjà commencé.
  const d = dernierDodo(c);
  if (d && !d.encours && maintenant < fin && maintenant >= d.vers - 2 * MIN && maintenant - d.vers < 12 * HEURE) { ouvre(d.vers); c.attente = true; c.issu = d.e; }

  for (const e of tous) {
    if (['dodo', 'bib', 'repas', 'tranche'].includes(e.k) || change(e)) continue;
    const choisie = dansDe(e), la = choisie && avec(choisie);
    if (!la && estMoment(choisie)) continue; // son moment n'a pas commencé : voir journeeEnTranches
    let i = r.length - 1;
    while (i > 0 && e.t < r[i].debut) i--;
    const t = la || r[i];
    if (t) (e.k === 'couche' ? t.couches : t.autres).push(e);
  }
  r.forEach((t, i) => {
    const suivante = r[i + 1], precedente = r[i - 1];
    t.couches.sort(parHeure); t.dodos.sort((a, b) => a.de - b.de);
    t.plus = !!t.marque?.plus;
    t.coupee = !!suivante?.coupe;
    // Un biberon en plus au milieu d'un éveil ne remet pas l'éveil à zéro.
    t.reveil = t.leve ?? t.debut; // le début de son éveil
    t.depuis = t.coupe && precedente && !precedente.dodos.length ? precedente.depuis : t.reveil;
    t.fin = suivante ? suivante.debut : Math.min(maintenant, fin);
    t.derniere = !suivante;
    t.ref = t.repere ?? t.repas[0]?.t ?? (t.attente ? maintenant : t.marque ? t.marque.t : t.debut);
    t.ml = t.repas.reduce((n, e) => n + (e.ml || 0), 0);
    t.dodo = t.dodos.reduce((n, x) => n + x.vers - x.de, 0);
    t.dort = t.dodos.some((x) => x.encours);
    const moment = [...t.cles].find(estMoment);
    if (moment) { t.jour = moment.slice(0, 10); t.moment = moment.slice(11); }
    if (t.dodos.length) {
      let de = t.reveil; t.eveil = 0; for (const x of t.dodos) { t.eveil += Math.max(0, x.de - de); de = Math.max(de, x.vers); }
      const d = t.dodos.at(-1);
      if (d.e.meme && d.e.fin && !d.encours && (suivante || maintenant - de < 9 * HEURE)) { t.apres = d; t.depuis = de; t.eveil += Math.max(0, (suivante ? suivante.debut : maintenant) - de); t.eveilEnCours = !suivante; }
    }
    else if (t.derniere && maintenant - t.debut < 9 * HEURE) { t.eveil = Math.max(0, maintenant - t.reveil); t.eveilEnCours = true; }
    else if (suivante) t.eveilSansDodo = Math.max(0, suivante.debut - t.reveil);
  });
  return r;
}

/* --- 3. Donner un nom à chaque tranche ------------------------------------------------------------ */
/** Pour chaque moment : quand il peut commencer, quand il est fini, et jusqu'à quand il attend si c'est son tour.
    Il attend plus longtemps (`suite`) quand elle sort d'un dodo noté, car rien ne manque, et pour la première tranche du jour : une grasse matinée reste un Réveil. */
export function bornes(plan) {
  const minuit = plan.length ? new Date(plan[0].milieu).setHours(24, 0, 0, 0) : 0;
  return plan.map((p, j) => {
    const avant = plan[j - 1], apres = plan[j + 1], a = (x) => (apres ? p.milieu + x * (apres.milieu - p.milieu) : Infinity);
    const nuit = avant && avant.milieu < minuit && p.milieu >= minuit; // après le coucher, un réveil dès 21 h, c'est déjà la nuit
    return { des: !avant ? -Infinity : Math.min(avant.milieu + 0.1 * (p.milieu - avant.milieu), nuit ? minuit - 3 * HEURE : Infinity), fini: a(0.5), jusqua: a(0.65), suite: a(0.85) };
  });
}
/** Les tranches prennent les moments dans l'ordre, sans en sauter : après Réveil vient Fin de matinée.
    On ne passe un moment que si son heure est vraiment finie (rien noté de la matinée, puis un biberon à 16 h).
    Tout part de l'heure où la tranche a commencé, jamais d'une heure devinée, et ce qui arrive ensuite ne change pas un nom déjà donné. */
export function suivre(duJour, plan, reel = duJour) {
  const b = bornes(plan), paires = new Map(), debut = (r) => r.repere ?? r.debut;
  for (const r of duJour) { const p = r.moment && plan.find((x) => x.cle === r.moment); if (p && !paires.has(p)) paires.set(p, r); } // rangées par vous
  const places = new Map([...paires].map(([p, r]) => [r, plan.indexOf(p)]));
  let dernier = -1;
  for (const r of duJour) {
    const t = debut(r), la = places.get(r);
    if (la !== undefined) { if (b[la].des <= t) dernier = Math.max(dernier, la); continue; }
    if (r.plus || r.moment) continue; // créée par vous : elle a déjà son nom
    const avant = reel[reel.indexOf(r) - 1], suite = dernier < 0 || !!avant?.apres || avant?.dodos.at(-1)?.vers === (r.leve ?? r.debut);
    let j = dernier + 1;
    while (j < plan.length && (paires.has(plan[j]) || t >= b[j][j > dernier + 1 ? 'fini' : suite ? 'suite' : 'jusqua'])) j++;
    if (j < plan.length && t >= b[j].des) { paires.set(plan[j], r); dernier = j; }
  }
  return paires;
}

export function journeeEnTranches(k, maintenant = Date.now()) {
  const { debut } = profil(), a = debutJournee(k, debut), b = finJournee(k, debut);
  const auj = k === jourActuel(), plan = prevues(k), eveilMax = etapeDuJour(k).eveil[1];
  const reel = reelles(a - 18 * HEURE, b + 12 * HEURE, maintenant, eveilMax);
  const duJour = reel.filter((r) => (r.jour ? r.jour === k : r.ref >= a && r.ref < b)), derniere = duJour.at(-1);
  const vive = auj && derniere?.derniere && (derniere.attente || maintenant - derniere.ref < 14 * HEURE) ? derniere : null;

  const paires = suivre(duJour, plan, reel), prises = new Set(paires.values()), fins = bornes(plan);
  const lignes = plan.map((p) => [paires.get(p) || null, p]);
  // Celles qui restent, et celles que vous avez créées, se glissent à leur heure.
  for (const r of duJour.filter((x) => !prises.has(x))) {
    let i = lignes.findLastIndex(([x]) => x && x.ref <= r.ref) + 1;
    while (i < lignes.length && !lignes[i][0] && lignes[i][1].milieu < r.ref) i++;
    lignes.splice(i, 0, [r, null]);
  }
  // Un petit mot, un médicament… mis d'avance dans un moment qui n'a pas commencé.
  const avance = store.evenements().filter((e) => !['bib', 'repas', 'dodo', 'couche', 'tranche'].includes(e.k) && dansDe(e).slice(0, 11) === `${k}:` && !reel.some((r) => r.autres.includes(e)));
  const dAvance = (cle) => avance.filter((e) => dansDe(e).slice(11) === cle);
  const ici = lignes.findIndex(([r]) => r && r === vive);
  const l = lignes.map(([r, p], i) => {
    const etat = r ? (r === vive ? 'cours' : 'passe') : !auj || i < ici || maintenant >= fins[plan.indexOf(p)][vive ? 'suite' : 'jusqua'] ? 'vide' : 'avenir';
    const autres = [...(r?.autres || []), ...(p ? dAvance(p.cle) : [])].sort(parHeure);
    return ligne(r, p, etat, autres, p ? `p${plan.indexOf(p)}` : r.marque ? `m${r.marque.id}` : `r${r.debut}`);
  });
  for (const nom of new Set(avance.map((e) => dansDe(e).slice(11)))) if (!plan.some((p) => p.cle === nom)) l.push({ ...ligne(null, null, 'vide', dAvance(nom), `n${l.length}`), nom: nom.replace(/~\d+$/, ''), moment: nom });
  // Une journée pas encore commencée à la première note : tout ce qui précède n'est pas « manqué ».
  if (auj && !duJour.length) l.forEach((x) => { if (x.etat === 'vide') x.etat = 'avant'; });
  else if (duJour.length && !reel.some((r) => r.ref < a)) l.slice(0, l.findIndex((x) => x.reel)).forEach((x) => { x.etat = 'avant'; });
  return { k, a, b, auj, plan, lignes: l, cours: l.find((x) => x.etat === 'cours') || null, suivante: l.find((x) => x.etat === 'avenir') || null, reel: duJour };
}
function ligne(r, p, etat, autres, id) {
  const notes = [...(r ? [...r.repas, ...r.couches, ...r.dodos.map((d) => d.e)] : []), ...autres].sort(parHeure);
  return { id, reel: r, prevu: p, etat, autres, notes, nom: r?.marque?.nom || p?.nom || r?.moment?.replace(/~\d+$/, '') || 'En plus' };
}

/** Ce qu'une note doit garder dans `dans` pour rester dans cette tranche. */
export function placeDans(l, k) {
  const r = l.reel, tenue = r && (r.moment ? `${r.jour}:${r.moment}` : r.plus ? `=${r.marque.id}` : ancre(r) && `=${ancre(r).id}`);
  return tenue || (l.prevu ? `${k}:${l.prevu.cle}` : l.moment ? `${k}:${l.moment}` : undefined);
}
/** La note qui porte le nom d'une tranche. */
export const ancre = (r) => r.repas[0] || r.dodos.find((d) => !d.suite)?.e || r.couches.find((e) => estMoment(dansDe(e)));

/** Un moment choisi garde sa journée, sauf si l'heure notée est celle d'une journée d'avant (la nuit, racontée le matin). */
export function bonJour(dans, t) {
  if (!estMoment(dans)) return dans;
  const k = journee(t, profil().debut);
  return k < dans.slice(0, 10) ? k + dans.slice(10) : dans;
}

/** La tranche où se trouve une note : { l, j }. */
export function trancheDe(e) {
  const k = journee(e.t, profil().debut), d = dansDe(e);
  for (const x of new Set([...(estMoment(d) ? [d.slice(0, 10)] : []), k, decaleCle(k, -1), decaleCle(k, 1)])) {
    const j = journeeEnTranches(x), l = j.lignes.find((y) => y.notes.some((n) => n.id === e.id));
    if (l) return { l, j };
  }
  return null;
}

/* --- Mots courts --------------------------------------------------------------- */
const serre = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
export const court = (m) => { m = Math.round(m); return m < 60 ? `${m} min` : m % 60 ? serre(m) : `${m / 60} h`; };
