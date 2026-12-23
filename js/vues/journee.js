/* La journée à votre façon : créer une tranche, la nommer, choisir les moments de la journée. Tout est partagé entre les deux téléphones. */
import * as store from '../store.js';
import { icone } from '../icones.js';
import { h, etape, profil } from '../commun.js';
import { planDe, planPerso, placer } from '../tranches.js';
import { feuille, fermer, dire, heureHtml, lireHeure } from '../feuilles.js';
import { deux } from '../age.js';

/* --- Nommer --------------------------------------------------------------- */
const IDEES = ['Biberon en plus', 'Petit creux', 'Réveil surprise', 'Câlin de nuit'];
const nomHtml = (nom = '') => `<div class="champ"><label class="champ__nom" for="tr-nom">Son nom</label><input class="saisie" id="tr-nom" name="nom" maxlength="24" value="${h(nom)}" placeholder="Le nom que vous voulez" enterkeyhint="done"><div class="puces">${IDEES.map((x) => `<button type="button" class="puce" data-idee>${x}</button>`).join('')}</div></div>`;
function lireNom(f) {
  const c = f.querySelector('[name=nom]');
  f.querySelectorAll('[data-idee]').forEach((b) => b.addEventListener('click', () => { c.value = b.textContent; }));
  return () => c.value.trim();
}

/** pour : la note à nommer, un repas le plus souvent. id : la fiche de la tranche si elle existe déjà. plus : la détacher de la tranche où elle est. */
export function nommer(pour, id, plus) {
  const m = id && store.lireFiche(id), e = store.lireFiche(m?.pour || pour);
  if (!m && !e) return;
  feuille({
    titre: plus ? 'Une tranche à part' : 'Renommer', sous: m?.plus || plus ? '' : 'Pour ce jour seulement', qui: 'florine',
    contenu: `${nomHtml(m?.nom)}${m ? `<button type="button" class="lien ${m.plus ? 'lien--alerte' : ''}" data-oter>${m.plus ? 'Supprimer cette tranche' : 'Reprendre le nom d’origine'}</button>` : ''}<div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret(f) {
      const nom = lireNom(f);
      f.querySelector('[data-oter]')?.addEventListener('click', () => { store.supprimer(m.id); fermer(); dire(m.plus ? 'Tranche supprimée, ses notes sont gardées' : 'Nom d’origine repris', () => store.restaurer(m)); });
      f.querySelector('[data-ok]').addEventListener('click', () => {
        if (!nom() && !plus) return f.querySelector('[name=nom]').focus();
        // Un identifiant tiré du repas : si vous renommez tous les deux, le dernier nom gagne, sans doublon.
        store.poser(m?.id || `${e.id}-t`, { k: 'tranche', t: m?.t ?? e.t, nom: nom() || 'En plus', pour: m ? m.pour : e.id, plus: m?.plus || plus ? 1 : undefined });
        fermer(); dire('C’est noté');
      });
    },
  });
}

/* --- Créer une tranche : un nom, une heure, puis la baguette s'ouvre dessus ---------- */
export function nouvelle(quand, montrer) {
  feuille({
    titre: 'Nouvelle tranche', sous: 'Un moment à vous dans sa journée', qui: 'florine',
    contenu: `${nomHtml()}${heureHtml(quand)}<div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Créer, puis remplir</button></div>`,
    pret(f) {
      const nom = lireNom(f), t = lireHeure(f);
      f.querySelector('[data-ok]').addEventListener('click', () => { const m = store.poser(store.nouvelId(), { k: 'tranche', t: t(), nom: nom() || 'En plus', plus: 1 }); fermer(); montrer(m); });
    },
  });
}

/* --- Les moments de la journée : leurs noms et leur ordre --------------------------- */
const ecrit = (m) => `${deux(Math.floor((m % 1440) / 60))}:${deux(m % 60)}`;
const mi = (x) => (x ? Math.round((x[0] + x[1]) / 2 / 5) * 5 : 0);
export function adapter() {
  const e = etape(), perso = planPerso(e), debut = (profil().debut ?? 7) * 60;
  const depuisDebut = (m) => (((Math.round(m) - debut) % 1440) + 1440) % 1440;
  const depart = (perso ? perso.map((t) => ({ ...t, m: depuisDebut(+t.h.slice(0, 2) * 60 + +t.h.slice(3)) })) : planDe(e).map((t) => ({ nom: t.nom, m: depuisDebut(((t.de + (t.a < t.de ? t.a + 24 : t.a)) / 2) * 60), quoi: t.quoi, eveil: mi(t.eveil), dodo: mi(t.dodo) }))).sort((a, b) => a.m - b.m);
  const ligne = (t, i = '') => `<li class="plan" data-i="${i}"><input class="saisie" name="nom" maxlength="24" value="${h(t?.nom)}" placeholder="Nom du moment" aria-label="Nom du moment"><button type="button" class="rond" data-monter aria-label="Monter">${icone('gauche')}</button><button type="button" class="rond" data-retirer aria-label="Retirer">${icone('poubelle')}</button></li>`;
  feuille({
    titre: 'Les moments de sa journée', sous: 'Leurs noms, dans l’ordre', qui: 'selene',
    contenu: `<ol class="plans">${depart.map(ligne).join('')}</ol><button type="button" class="bouton bouton--doux bouton--large" data-plus>${icone('plus')} Ajouter un moment</button>
      <p class="petit">Pour tous les jours de cette étape, sur vos deux téléphones.</p>
      ${perso ? '<button type="button" class="lien" data-defaut>Revenir aux moments de son âge</button>' : ''}<p class="erreur" role="alert" hidden></p><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret(f) {
      const ol = f.querySelector('.plans'), err = f.querySelector('.erreur');
      f.querySelector('[data-plus]').addEventListener('click', () => { ol.insertAdjacentHTML('beforeend', ligne()); ol.lastElementChild.querySelector('input').focus(); });
      ol.addEventListener('click', (x) => {
        const li = x.target.closest('li');
        if (x.target.closest('[data-retirer]')) li.remove();
        if (x.target.closest('[data-monter]')) li.previousElementSibling?.before(li);
      });
      f.querySelector('[data-defaut]')?.addEventListener('click', () => { store.supprimer(`plan-${e.de}`); fermer(); dire('Les moments de son âge sont de retour'); });
      f.querySelector('[data-ok]').addEventListener('click', () => {
        const l = [...ol.children].map((li) => ({ quoi: 'bib', m: null, ...depart[li.dataset.i], nom: li.querySelector('[name=nom]').value.trim() || 'Moment' }));
        if (!l.length) { err.textContent = 'Gardez au moins un moment.'; err.hidden = false; return; }
        const ms = placer(l.map((t) => t.m));
        store.regler(`plan-${e.de}`, l.map(({ m, ...t }, i) => ({ ...t, h: ecrit(ms[i] + debut) })));
        fermer(); dire('C’est gardé, pour vous deux');
      });
    },
  });
}
