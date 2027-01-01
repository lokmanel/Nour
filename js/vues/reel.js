/* Le réel à l'écran : sa colonne dans l'agenda, et son évolution jour après jour. */
import { icone } from '../icones.js';
import { h, jourActuel } from '../commun.js';
import { deCle, decaleCle, dateLongue, dateCourte } from '../age.js';
import { court } from '../tranches.js';
import * as R from '../reel.js';

let fin = null, suivie = ''; // le dernier des 7 jours affichés, et la tranche choisie ('' : toute la journée)
export const voirJusqua = (k) => { fin = k && k < jourActuel() ? k : null; };
export const suivre = (i) => { suivie = R.aSuivre()[i]?.cle || ''; };

/* --- Sa colonne « Réel » --------------------------------------------------------- */
const dit = (m) => (m === undefined ? 'pas noté' : m < 1 ? 'aucun' : court(m));
/** Une tranche vécue : son nom, puis son éveil et son dodo, chacun sur sa couleur quand la place le permet. */
function vraie(t, y) {
  const haut = y(t.bouts[0].de), H = Math.max(y(t.bouts.at(-1).a) - haut - 2, 6), px = (m) => Math.max(0, y(m) - haut), l = [];
  const fond = t.bouts.map((b) => `var(--v-${b.sorte}) ${px(b.de)}px ${px(b.a)}px`).join(', ');
  let c = t.suite ? 5 : 4;
  const met = (html, pas, des = 0) => { for (const u of [Math.max(c, des), c]) if (u + pas <= H + 1) { l.push(`<span style="top:${u}px">${html}</span>`); c = u + pas; return true; } return false; };
  const nom = (deux) => met(`<b class="${deux ? 'deux-l' : ''}">${h(t.nom)}</b>`, deux ? 31 : 17), dodo = t.bouts.find((b) => b.sorte !== 'eveil');
  (t.nom.length > 10 && H > 66 && nom(true)) || nom(false);
  if (!t.suite) met(`<small>${icone('vitd')}${t.eveil === undefined ? '…' : dit(t.eveil)}</small>`, 16);
  if (dodo) met(`<small>${icone('dodo')}${dit(t.dodo)}</small>`, 16, px(dodo.de) + 3);
  return `<button class="ag__v${t.suite ? ' ag__v--suite' : ''}${t.encours ? ' ag__v--vif' : ''}" style="top:${haut}px;height:${H}px;background:linear-gradient(${fond})" data-a="agd-reel:${t.k}:${h(t.id)}" aria-label="${h(t.nom)}, réel : éveil ${dit(t.eveil)}, dodo ${dit(t.dodo)}${t.encours ? ', en cours' : ''}">${l.join('')}</button>`;
}
export const colonneReelle = (k, y) => R.vecu(k).map((t) => vraie(t, y)).join('');

/* --- Son évolution ----------------------------------------------------------------- */
const MOTS = { eveil: ['Éveil', 'vitd'], dodo: ['Dodo', 'dodo'] };
const jourCourt = (k) => deCle(k).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
const ecart = (m) => (m === undefined ? '' : Math.abs(m) < 3 ? 'stable en 7 jours' : `${court(Math.abs(m))} de ${m > 0 ? 'plus' : 'moins'} en 7 jours`);

function tableau(e) {
  const max = (q) => Math.max(1, ...e.jours.map((x) => x[q] || 0)), tete = (q) => `<th scope="col"><span>${icone(MOTS[q][1])}${MOTS[q][0]}</span>${e[q].m === undefined ? '' : `<b>${court(e[q].m)}</b><small>en moyenne</small>${e[q].ecart === undefined ? '' : `<small>${ecart(e[q].ecart)}</small>`}`}</th>`;
  const case_ = (x, q) => {
    const v = x[q], court_ = x.encours && (x.encours === 'jour' || x.encours === q);
    return `<td class="evo__${q}${court_ ? ' evo__vif' : ''}" style="--p:${v === undefined ? 0 : (v / max(q)).toFixed(3)};${e[q].m === undefined ? '' : `--m:${(e[q].m / max(q)).toFixed(3)}`}"><i></i><span>${v === undefined ? '–' : v < 1 ? 'aucun' : court(v)}</span></td>`;
  };
  return `<table class="evo"><thead><tr><th scope="col"><span class="hors">Jour</span></th>${tete('eveil')}${tete('dodo')}</tr></thead>
    <tbody>${e.jours.map((x) => `<tr><th scope="row"><button data-a="agd-ouvrir:${x.k}" aria-label="Ouvrir ${dateLongue(x.k)}"><b>${jourCourt(x.k)}</b> ${deCle(x.k).getDate()}${x.encours ? '<small>en cours</small>' : x.partiel ? '<small>incomplet</small>' : ''}</button></th>${case_(x, 'eveil')}${case_(x, 'dodo')}</tr>`).join('')}</tbody></table>`;
}
/** Les 7 jours côte à côte, heure par heure. */
function semaine(jours, zero) {
  const pc = (m) => `${(((m - zero) / 1440) * 100).toFixed(2)}%`, heures = [0, 5, 11, 17, 23].map((x) => x * 60 + zero);
  return `<div class="gs" role="group" aria-label="Ses 7 jours, heure par heure"><div class="gs__hs">${heures.map((m) => `<span style="top:${pc(m)}">${(m / 60) % 24}\u00a0h</span>`).join('')}</div>
    ${jours.map((k) => `<button data-a="agd-ouvrir:${k}" aria-label="Ouvrir ${dateLongue(k)}"><span class="gs__j">${jourCourt(k).slice(0, 1).toUpperCase()}<b>${deCle(k).getDate()}</b></span><span class="gs__c">${R.vecu(k).map((t) => t.bouts.map((b) => `<i class="gs__${b.sorte}${suivie && t.cle !== suivie ? ' gs__loin' : ''}" style="top:${pc(b.de)};height:${(((b.a - b.de) / 1440) * 100).toFixed(2)}%"></i>`).join('')).join('')}</span></button>`).join('')}</div>`;
}

export function evolution(zero) {
  const auj = jourActuel(), f = fin && fin < auj ? fin : auj, l = R.aSuivre(); if (suivie && !l.some((x) => x.cle === suivie)) suivie = '';
  const e = R.evolution(f, suivie), rien = e.jours.every((x) => x.eveil === undefined && x.dodo === undefined), vers = (k) => dateCourte(k);
  return `<div class="jour"><button class="rond" data-a="agd-evo:${decaleCle(f, -7)}" aria-label="Les 7 jours d’avant">${icone('gauche')}</button><div><h2>${vers(e.jours[0].k)} – ${vers(f)}</h2><p>${f === auj ? 'Ses 7 derniers jours' : 'De 7 h à 7 h chaque jour'}</p></div><button class="rond" data-a="agd-evo:${decaleCle(f, 7)}" aria-label="Les 7 jours d’après" ${f === auj ? 'disabled' : ''}>${icone('chevron')}</button></div>
    <div class="puces puces--file" data-defile role="group" aria-label="Quelle tranche ?"><button class="puce" data-a="agd-suivre:-1" aria-pressed="${!suivie}">Toute la journée</button>${l.map((x, i) => `<button class="puce" data-a="agd-suivre:${i}" aria-pressed="${x.cle === suivie}">${h(x.nom)}</button>`).join('')}</div>
    <div class="carte evo-carte">${rien ? `<p>Rien de noté ${suivie ? 'dans cette tranche ' : ''}sur ces 7 jours.</p>` : tableau(e)}</div>
    <section class="bloc"><h2>Heure par heure</h2><div class="carte evo-carte">${semaine(e.jours.map((x) => x.k), zero)}</div></section>
    <p class="petit">Jaune : éveillée. Violet : elle dort. Rayé : dodo pas noté, il ne compte pas dans la moyenne. Touchez un jour pour l’ouvrir.</p>`;
}
