/* Les rituels du matin et du soir : une liste à cocher, partagée. */
import * as store from '../store.js';
import { icone } from '../icones.js';
import { h, ageActuel, jourActuel, profil } from '../commun.js';
import { RITUELS, SOINS } from '../contenu.js';
import { feuille, fermer, dire } from '../feuilles.js';

export const rituelDuMoment = () => { const x = new Date().getHours(); return x >= profil().debut && x < 14 ? 'matin' : 'soir'; }; // tôt le matin, c'est encore la soirée d'hier
const court = (t) => { let x = 5381; for (const c of t) x = ((x * 33) ^ c.charCodeAt(0)) >>> 0; return x.toString(36); };

const deSonAge = (l) => { const m = ageActuel().mois; return l.filter(([, a = 0, b = 999]) => m >= a && m < b).map(([t]) => t); };
const simple = (t) => t.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Un rituel adapté avant l'arrivée des soins (sans la marque `soins`) les reçoit après le biberon. Ensuite, votre liste fait foi. */
export function etapesDe(quoi) {
  const f = store.lireFiche(`rituel-${quoi}`);
  if (!f?.v) return deSonAge(RITUELS[quoi].etapes);
  if (f.soins || !SOINS[quoi]) return f.v;
  const manque = deSonAge(SOINS[quoi]).filter((t) => !f.v.some((x) => simple(x).includes(simple(t))));
  const i = f.v.findLastIndex((x) => /biberon/i.test(x)) + 1 || f.v.length;
  return [...f.v.slice(0, i), ...manque, ...f.v.slice(i)];
}
const idCoche = (quoi, t) => `c-${jourActuel().replace(/-/g, '')}-${quoi}-${court(t)}`;
const estVitD = (t) => /^vitamine d$/i.test(t.trim());
const vitDuJour = () => { const j = jourActuel(); return store.evenements('vitd').filter((e) => e.t >= +new Date(`${j}T00:00`)).pop(); };

export const estCoche = (quoi, t) => (estVitD(t) ? vitDuJour() : store.lireFiche(idCoche(quoi, t)));
export const avancement = (quoi) => { const l = etapesDe(quoi); return { total: l.length, fait: l.filter((t) => estCoche(quoi, t)).length }; };

/** Coche ou décoche. Rend true si le rituel vient d'être terminé. */
export function cocher(quoi, i) {
  const t = etapesDe(quoi)[i]; if (t === undefined) return false;
  const f = estCoche(quoi, t);
  if (f) store.supprimer(f.id);
  else if (estVitD(t)) store.poser(store.nouvelId(), { k: 'vitd', t: Date.now() });
  else store.poser(idCoche(quoi, t), { v: 1 });
  const a = avancement(quoi);
  return !f && a.fait === a.total;
}

export function rituels(ui) {
  const quoi = ui.rituel || rituelDuMoment(), R = RITUELS[quoi], l = etapesDe(quoi), a = avancement(quoi);
  const berceuse = store.reglage('berceuse', ''), mots = store.reglage('mots', '');
  return `<div class="choix" role="group" aria-label="Quel rituel ?">${Object.entries(RITUELS).map(([k, r]) => `<button data-a="rituel:${k}" aria-pressed="${k === quoi}">${r.titre}</button>`).join('')}</div>
    <section class="carte carte--rituel carte--${quoi}">
      <div class="rituel__tete"><div><h2>${R.titre}</h2><p>${R.quand}</p></div><p class="rituel__nb"><b>${a.fait}</b> / ${a.total}</p></div>
      <ol class="coches">${l.map((t, i) => { const f = estCoche(quoi, t); return `<li><button class="etape" role="checkbox" aria-checked="${!!f}" data-a="cocher:${quoi}:${i}"><span class="etape__o">${icone('ok')}</span><span>${h(t)}</span>${f?.par ? `<small>${h(f.par.slice(0, 8))}</small>` : ''}</button></li>`; }).join('')}</ol>
      ${a.fait === a.total && a.total ? '<p class="rituel__fin">Rituel accompli. Bravo à vous deux.</p>' : ''}
    </section>
    <button class="lien" data-a="editer-rituel:${quoi}">${icone('crayon')} Adapter ce rituel</button>
    <section class="bloc"><h2>Rien qu’à nous</h2><div class="lignes">
      <button class="ligne" data-a="texte:berceuse">${icone('dodo')}<span><b>Notre berceuse du soir</b><small class="${berceuse ? 'cite' : ''}">${berceuse ? h(berceuse) : 'À écrire ensemble'}</small></span>${icone('crayon', 'ico--p')}</button>
      <button class="ligne" data-a="texte:mots">${icone('note')}<span><b>Nos mots pour lui dire bonne nuit</b><small class="${mots ? 'cite' : ''}">${mots ? h(mots) : 'Toujours les mêmes, chaque soir'}</small></span>${icone('crayon', 'ico--p')}</button></div></section>`;
}

export function editerRituel(quoi) {
  feuille({
    titre: `Adapter ${RITUELS[quoi].titre.toLowerCase()}`, sous: 'Une étape par ligne, dans l’ordre', qui: 'selene',
    contenu: `<label class="champ"><span class="sr">Étapes</span><textarea class="saisie" rows="9" name="l">${h(etapesDe(quoi).join('\n'))}</textarea></label>
      <button class="lien" data-defaut>Revenir aux conseils de son âge</button><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret(f) {
      f.querySelector('[data-ok]').addEventListener('click', () => { const l = [...new Set(f.querySelector('[name=l]').value.split('\n').map((x) => x.trim()).filter(Boolean))].slice(0, 20); if (!l.length) return dire('Gardez au moins une étape'); store.poser(`rituel-${quoi}`, { v: l, soins: 1 }); fermer(); dire('Rituel adapté pour vous deux'); });
      f.querySelector('[data-defaut]').addEventListener('click', () => { store.supprimer(`rituel-${quoi}`); fermer(); dire('Le rituel suit de nouveau son âge'); });
    },
  });
}
export function editerTexte(id) {
  const T = { berceuse: ['Notre berceuse du soir', 'Le titre, ou les paroles en entier'], mots: ['Nos mots pour bonne nuit', 'Ceux qu’elle entendra chaque soir'] }[id];
  feuille({ titre: T[0], sous: T[1], qui: 'selene', contenu: `<label class="champ"><span class="sr">${T[0]}</span><textarea class="saisie" rows="7" name="t" maxlength="3000">${h(store.reglage(id, ''))}</textarea></label><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret: (f) => f.querySelector('[data-ok]').addEventListener('click', () => { store.regler(id, f.querySelector('[name=t]').value.trim()); fermer(); }) });
}
