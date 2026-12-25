/* Une tranche à l'écran : ce qui s'y est passé, et la baguette pour y ajouter tout ce qu'on veut, à n'importe quel moment. */
import * as store from '../store.js';
import { icone } from '../icones.js';
import { h, TYPES, typesVisibles } from '../commun.js';
import { hm, MIN } from '../age.js';
import { court, placeDans, ancre } from '../tranches.js';
import { feuille, noter, noterEveil } from '../feuilles.js';
import { nommer } from './journee.js';

export const nomCouche = (l) => (l.length > 1 ? `${l.length} fois` : l[0].pipi && l[0].selles ? 'pipi, selles' : l[0].selles ? 'selles' : 'pipi');
export const nomRepas = (r) => (r.ml ? `${r.ml} ml` : r.repas[0]?.quoi?.slice(0, 14) || 'mangé');
const milieu = ([a, b]) => ((a + b) / 2) * MIN;

/* --- Noter dans une tranche ------------------------------------------------------------- */
/** L'heure proposée : maintenant, sauf dans une tranche déjà passée. */
function proposer(l, j, k) {
  const { reel: r, prevu: p } = l, t = Date.now();
  if (l.etat === 'cours' || l.etat === 'avenir' || r?.dort) return [];
  const suivante = j.lignes.slice(j.lignes.indexOf(l) + 1).find((x) => x.reel)?.reel, borne = Math.min(suivante ? suivante.debut - MIN : Infinity, j.b - MIN, t);
  const debut = Math.ceil((r?.debut ?? 0) / MIN) * MIN; // le champ heure s'arrête à la minute
  const dedans = (x) => Math.max(debut, Math.min(x, borne));
  const base = r ? r.repas[0]?.t ?? r.ref : Math.min(p?.milieu ?? l.notes[0]?.t ?? t, borne - 5 * MIN), dernier = l.notes.at(-1)?.t ?? base;
  if (k === 'dodo') {
    const de = r?.dodos.length ? dedans(r.dodos.at(-1).vers + 15 * MIN) : dedans((r?.debut ?? base) + milieu(p?.eveil || [45, 75]));
    const fin = Math.min(borne, de + milieu(p?.dodo || [45, 75]));
    return fin - de >= 20 * MIN ? [de, fin] : [Math.max(debut, borne - 20 * MIN), Math.max(debut + MIN, borne)];
  }
  if (k === 'bib' || k === 'repas') return [r?.repas.length ? dedans(dernier + 15 * MIN) : dedans(base)];
  return [dedans(base + 15 * MIN)];
}
export const noterDans = (l, j, k) => { const [quand, fin] = proposer(l, j, k); noter(k, null, quand, fin, { dans: placeDans(l, j.k), nom: l.nom }); };

const gestes = () => `<div class="gestes">${typesVisibles().map((k) => `<button type="button" class="geste geste--${TYPES[k].ton}" data-k="${k}">${icone(k)}<span>${TYPES[k].nom}</span></button>`).join('')}</div>`;
const surGeste = (f, fn) => f.querySelectorAll('.geste').forEach((b) => b.addEventListener('click', () => fn(b.dataset.k)));

/** La baguette d'une tranche : tout ce qu'on peut y noter, et ce qui y est déjà. */
export function ouvrirTranche(l, j) {
  const r = l.reel, a = r && ancre(r), m = r?.marque;
  const parts = (r?.repas || []).slice(1).map((e) => `<button type="button" class="lien" data-part="${h(e.id)}">${icone('plus')} Faire une tranche à part avec ${e.k === 'bib' ? 'le biberon' : 'le repas'} de ${hm(e.t)}</button>`).join('');
  feuille({
    titre: h(l.nom), sous: 'Que s’est-il passé ?', qui: 'solea',
    contenu: `${gestes()}${l.notes.length ? `<h3 class="ss-titre">Déjà noté</h3><ol class="fil">${l.notes.map(evenementHtml).join('')}</ol>` : ''}
      ${r?.issu && !r.repas.length || r?.apres ? `<button type="button" class="lien" data-eveil>${icone('vitd')} Changer son éveil de tranche</button>` : ''}
      ${a || m ? `<div class="liens"><button type="button" class="lien" data-nom>${icone('crayon')} ${m?.plus ? 'Renommer ou supprimer' : l.nom === 'En plus' ? 'Lui donner un nom' : 'Renommer'}</button>${parts}</div>` : ''}
      ${l.prevu?.mot ? `<p class="petit">${l.prevu.mot}</p>` : ''}`,
    pret(f) {
      surGeste(f, (k) => noterDans(l, j, k));
      f.querySelectorAll('.ev').forEach((b) => b.addEventListener('click', () => { const e = store.lireFiche(b.dataset.a.slice(9)); if (e) noter(e.k, e); }));
      f.querySelector('[data-eveil]')?.addEventListener('click', () => ouvrirEveil(l));
      f.querySelector('[data-nom]')?.addEventListener('click', () => nommer(a?.id, m?.id));
      f.querySelectorAll('[data-part]').forEach((b) => b.addEventListener('click', () => nommer(b.dataset.part, null, true)));
    },
  });
}

/** La grande baguette du bas : la même chose, d'où qu'on soit. */
export function baguette(j, creer) {
  let ou = null;
  feuille({
    titre: 'Que s’est-il passé ?', qui: 'solea',
    contenu: `<div class="puces puces--file" role="group" aria-label="Dans quelle tranche ?"><button type="button" class="puce" data-ou aria-pressed="true">En ce moment</button>${j.lignes.map((l) => `<button type="button" class="puce" data-ou="${h(l.id)}" aria-pressed="false">${h(l.nom)}</button>`).join('')}</div>
      ${gestes()}<button type="button" class="bouton bouton--contour bouton--large" data-creer>${icone('baguette')} Nouvelle tranche</button>`,
    pret(f) {
      f.querySelectorAll('[data-ou]').forEach((b) => b.addEventListener('click', () => { ou = j.lignes.find((l) => l.id === b.dataset.ou) || null; f.querySelectorAll('[data-ou]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
      surGeste(f, (k) => (ou ? noterDans(ou, j, k) : noter(k)));
      f.querySelector('[data-creer]').addEventListener('click', creer);
    },
  });
}

/** Le soleil : l'heure de son réveil. */
const eveilReglable = (r) => !!r && !!(r.issu || r.apres || ancre(r));
export const ouvrirEveil = (l) => eveilReglable(l.reel) && noterEveil(l.reel, l.nom, ancre(l.reel));

/* --- Dans la liste ------------------------------------------------------------------------ */
export function ligneHtml(l) {
  const { reel: r, prevu: p, etat } = l;
  const cas = (k, liste, val, ton, sous = '') => (liste.length
    ? `<button class="cs cs--${ton}" data-a="${liste.length === 1 ? `corriger:${h(liste[0].id)}` : `tranche:${h(l.id)}`}">${icone(k)}<b>${val}</b>${sous}</button>`
    : `<button class="cs cs--vide" data-a="case:${h(l.id)}:${k}" aria-label="Noter : ${TYPES[k].nom.toLowerCase()}, ${h(l.nom)}">${icone(k)}<span>${TYPES[k].nom}</span></button>`);
  const eveil = r?.eveil ?? (p?.dodo && !r?.coupee ? undefined : r?.eveilSansDodo); // dodo pas noté : on ne devine pas son éveil
  const heure = !r ? '' : r.attente && !r.couches.length ? 'en attente' : hm(r.repas[0]?.t ?? (r.marque ? r.ref : l.notes[0]?.t ?? r.debut));
  return `<li class="tr tr--${r ? etat : 'libre'}" data-l="${h(l.id)}"${etat === 'cours' ? ' aria-current="true"' : ''}>
    <button class="tr__tete" data-a="tranche:${h(l.id)}"><b>${h(l.nom)}</b>${heure ? `<span class="tr__h">${heure}</span>` : ''}<span class="tr__bag">${icone('baguette')}</span></button>
    ${r ? `<div class="tr__g">${cas(r.repas.length && !r.ml ? 'repas' : p?.quoi || 'bib', r.repas, r.repas.length ? nomRepas(r) : '', 'rose')}
      <button class="cs cs--soleil${eveil === undefined ? ' cs--rien' : ''}" ${eveilReglable(r) ? `data-a="eveil:${h(l.id)}"` : 'disabled'}>${icone('vitd')}<b>${eveil === undefined ? 'éveil' : r.dodos[0]?.suite && !eveil ? 'aucun' : court(eveil / MIN)}</b></button>
      ${cas('couche', r.couches, r.couches.length ? nomCouche(r.couches) : '', 'lagon')}
      ${cas('dodo', r.dodos.map((d) => d.e), court(r.dodo / MIN), 'violet')}</div>` : ''}
    ${l.autres.length ? `<p class="tr__aussi">${l.autres.map((e) => `<button data-a="corriger:${h(e.id)}">${icone(e.k)}<span>${e.k === 'note' ? `« ${h(e.mot?.slice(0, 60))} »` : `${TYPES[e.k]?.nom}${['temp', 'med', 'ventre', 'poids'].includes(e.k) ? ` ${h(TYPES[e.k].dire(e))}` : ''}`} <small>${hm(e.t)}</small></span></button>`).join('')}</p>` : ''}</li>`;
}

export function evenementHtml(e) {
  const T = TYPES[e.k]; if (!T) return '';
  const d = T.dire(e);
  return `<li><button class="ev ev--${T.ton}" data-a="corriger:${h(e.id)}"><time>${hm(e.t)}</time><span class="ev__ico">${icone(e.k)}</span><span class="ev__txt"><b>${T.nom}${d ? `<em> ${h(d)}</em>` : ''}</b>${e.mot ? `<small>« ${h(e.mot)} »</small>` : ''}</span>${e.par ? `<span class="ev__par" title="${h(e.par)}">${h(e.par.slice(0, 8))}</span>` : ''}</button></li>`;
}
