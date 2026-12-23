/* Adapter la journée type : une ligne par tranche, partagée entre les deux téléphones. */
import * as store from '../store.js';
import { icone } from '../icones.js';
import { h, etape } from '../commun.js';
import { planDe, planPerso } from '../tranches.js';
import { feuille, fermer, dire } from '../feuilles.js';
import { deux } from '../age.js';

const heure = (x) => { const m = Math.round((((x % 24) + 24) % 24) * 60) % 1440; return `${deux(Math.floor(m / 60))}:${deux(m % 60)}`; };
const mi = (x) => (x ? Math.round((x[0] + x[1]) / 2 / 5) * 5 : '');

export function adapter() {
  const e = etape(), perso = planPerso(e);
  const ligne = (t = { nom: '', h: '', quoi: 'bib' }) => `<li class="plan" data-quoi="${t.quoi}"><input class="saisie" name="nom" maxlength="24" value="${h(t.nom)}" placeholder="Nom de la tranche" aria-label="Nom de la tranche"><button type="button" class="rond" data-retirer aria-label="Retirer cette tranche">${icone('poubelle')}</button>
      <label><span>Repas vers</span><input class="saisie" type="time" name="h" value="${t.h}"></label><label><span>Lait, ml</span><input class="saisie" name="ml" inputmode="numeric" value="${t.ml || ''}" placeholder="–"></label><label><span>Éveil, min</span><input class="saisie" name="eveil" inputmode="numeric" value="${t.eveil || ''}" placeholder="–"></label><label><span>Dodo, min</span><input class="saisie" name="dodo" inputmode="numeric" value="${t.dodo || ''}" placeholder="–"></label></li>`;
  const depart = perso || planDe(e).map((t) => ({ nom: t.nom, h: heure((t.de + (t.a < t.de ? t.a + 24 : t.a)) / 2), quoi: t.quoi, eveil: mi(t.eveil), dodo: mi(t.dodo) }));
  feuille({
    titre: 'Votre journée type', sous: 'Un repas, un éveil, un dodo par tranche', qui: 'selene',
    contenu: `<ol class="plans">${depart.map(ligne).join('')}</ol><button type="button" class="bouton bouton--doux bouton--large" data-plus>${icone('plus')} Ajouter une tranche</button>
      <p class="petit">Laissez une case vide quand rien n’est prévu. Quand elle passera à l’étape suivante, une nouvelle journée type de son âge prendra la suite.</p>
      ${perso ? '<button type="button" class="lien" data-defaut>Revenir à la journée type de son âge</button>' : ''}<p class="erreur" role="alert" hidden></p><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret(f) {
      const ol = f.querySelector('.plans'), err = f.querySelector('.erreur');
      f.querySelector('[data-plus]').addEventListener('click', () => { ol.insertAdjacentHTML('beforeend', ligne()); ol.lastElementChild.querySelector('input').focus(); });
      ol.addEventListener('click', (x) => x.target.closest('[data-retirer]')?.closest('li').remove());
      f.querySelector('[data-defaut]')?.addEventListener('click', () => { store.supprimer(`plan-${e.de}`); fermer(); dire('La journée type suit de nouveau son âge'); });
      f.querySelector('[data-ok]').addEventListener('click', () => {
        const n = (li, q, max) => { const v = parseInt(li.querySelector(`[name=${q}]`).value, 10); return v > 0 ? Math.min(v, max) : 0; };
        const l = [...ol.children].map((li) => ({ nom: li.querySelector('[name=nom]').value.trim() || 'Tranche', h: li.querySelector('[name=h]').value, quoi: li.dataset.quoi, ml: n(li, 'ml', 400), eveil: n(li, 'eveil', 720), dodo: n(li, 'dodo', 840) })).filter((t) => t.h);
        if (!l.length) { err.textContent = 'Gardez au moins une tranche, avec son heure.'; err.hidden = false; return; }
        store.regler(`plan-${e.de}`, l.sort((a, b) => (a.h < b.h ? -1 : 1))); fermer(); dire('Journée type adaptée, pour vous deux');
      });
    },
  });
}
