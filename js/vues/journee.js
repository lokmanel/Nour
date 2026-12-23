/* La journée à votre façon : créer une tranche, la nommer, adapter la journée type. Tout est partagé entre les deux téléphones. */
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

/** pour : le repas à nommer. id : la fiche de la tranche si elle existe déjà. plus : la détacher de la tranche où elle est. */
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

/* --- Créer une tranche -------------------------------------------------------- */
export function nouvelle(quand, montrer) {
  const choix = [['bib', 'Biberon'], ['pipi', 'Pipi'], ['selles', 'Selles']];
  feuille({
    titre: 'Nouvelle tranche', sous: 'Un moment à vous dans sa journée', qui: 'florine',
    contenu: `${nomHtml()}${heureHtml(quand)}
      <div class="champ"><span class="champ__nom" id="tr-quoi">Que s’est-il passé ?</span><div class="puces" role="group" aria-labelledby="tr-quoi">${choix.map(([k, x]) => `<button type="button" class="puce" data-quoi="${k}" aria-pressed="${k === 'bib'}">${x}</button>`).join('')}</div></div>
      <div class="pas" data-lait><button type="button" class="rond rond--gros" data-pas="-10" aria-label="10 ml de moins">${icone('moins')}</button><label class="pas__val"><input inputmode="numeric" value="60" maxlength="3" aria-label="Quantité bue en millilitres"> ml</label><button type="button" class="rond rond--gros" data-pas="10" aria-label="10 ml de plus">${icone('plus')}</button></div>
      <p class="petit">Le dodo et le reste s’ajoutent ensuite dans la tranche.</p><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Créer la tranche</button></div>`,
    pret(f) {
      const nom = lireNom(f), t = lireHeure(f), lait = f.querySelector('[data-lait]'), ml = lait.querySelector('input');
      const valeur = () => Math.max(0, Math.min(400, parseInt(ml.value, 10) || 0)), oui = (k) => f.querySelector(`[data-quoi=${k}]`).getAttribute('aria-pressed') === 'true';
      f.querySelectorAll('[data-quoi]').forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); lait.hidden = !oui('bib'); }));
      lait.querySelectorAll('[data-pas]').forEach((b) => b.addEventListener('click', () => { ml.value = Math.max(10, Math.min(400, valeur() + +b.dataset.pas)); }));
      f.querySelector('[data-ok]').addEventListener('click', () => {
        const debut = t(), faits = [];
        const poser = (id, d) => { faits.push(id); return store.poser(id, d); };
        const bib = oui('bib') && valeur() ? poser(store.nouvelId(), { k: 'bib', t: debut, ml: valeur() }) : null;
        if (oui('pipi') || oui('selles')) poser(store.nouvelId(), { k: 'couche', t: debut, pipi: oui('pipi') ? 1 : undefined, selles: oui('selles') ? 1 : undefined });
        const m = poser(bib ? `${bib.id}-t` : store.nouvelId(), { k: 'tranche', t: debut, nom: nom() || 'En plus', pour: bib?.id, plus: 1 });
        fermer(); montrer(m); dire(`« ${m.nom} » ajoutée`, () => faits.forEach(store.supprimer));
      });
    },
  });
}

/* --- Adapter la journée type ------------------------------------------------------ */
const ecrit = (m) => `${deux(Math.floor((m % 1440) / 60))}:${deux(m % 60)}`;
const mi = (x) => (x ? Math.round((x[0] + x[1]) / 2 / 5) * 5 : '');
export function adapter() {
  const e = etape(), perso = planPerso(e), debut = (profil().debut ?? 7) * 60;
  const depuisDebut = (m) => (((Math.round(m) - debut) % 1440) + 1440) % 1440;
  const champ = (nom, texte, v) => `<label><span>${texte}</span><input class="saisie" name="${nom}" inputmode="numeric" value="${v || ''}" placeholder="–"></label>`;
  const ligne = (t = { nom: '', m: null, quoi: 'bib' }) => `<li class="plan" data-quoi="${t.quoi}" data-m="${t.m ?? ''}"><div class="plan__tete"><input class="saisie" name="nom" maxlength="24" value="${h(t.nom)}" placeholder="Nom de la tranche" aria-label="Nom de la tranche"><button type="button" class="rond" data-monter aria-label="Monter cette tranche">${icone('gauche')}</button><button type="button" class="rond" data-retirer aria-label="Retirer cette tranche">${icone('poubelle')}</button></div>
      ${champ('ml', 'Lait, ml', t.ml)}${champ('eveil', 'Éveil, min', t.eveil)}${champ('dodo', 'Dodo, min', t.dodo)}</li>`;
  const depart = (perso ? perso.map((t) => ({ ...t, m: depuisDebut(+t.h.slice(0, 2) * 60 + +t.h.slice(3)) })) : planDe(e).map((t) => ({ nom: t.nom, m: depuisDebut(((t.de + (t.a < t.de ? t.a + 24 : t.a)) / 2) * 60), quoi: t.quoi, eveil: mi(t.eveil), dodo: mi(t.dodo) }))).sort((a, b) => a.m - b.m);
  feuille({
    titre: 'Votre journée type', sous: 'Dans l’ordre de sa journée', qui: 'selene',
    contenu: `<ol class="plans">${depart.map(ligne).join('')}</ol><button type="button" class="bouton bouton--doux bouton--large" data-plus>${icone('plus')} Ajouter une tranche</button>
      <p class="petit">Laissez une case vide quand rien n’est prévu. Quand elle passera à l’étape suivante, une nouvelle journée type de son âge prendra la suite.</p>
      ${perso ? '<button type="button" class="lien" data-defaut>Revenir à la journée type de son âge</button>' : ''}<p class="erreur" role="alert" hidden></p><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret(f) {
      const ol = f.querySelector('.plans'), err = f.querySelector('.erreur');
      f.querySelector('[data-plus]').addEventListener('click', () => { ol.insertAdjacentHTML('beforeend', ligne()); ol.lastElementChild.querySelector('input').focus(); });
      ol.addEventListener('click', (x) => {
        const li = x.target.closest('li');
        if (x.target.closest('[data-retirer]')) li.remove();
        if (x.target.closest('[data-monter]')) li.previousElementSibling?.before(li);
      });
      f.querySelector('[data-defaut]')?.addEventListener('click', () => { store.supprimer(`plan-${e.de}`); fermer(); dire('La journée type suit de nouveau son âge'); });
      f.querySelector('[data-ok]').addEventListener('click', () => {
        const n = (li, q, max) => { const v = parseInt(li.querySelector(`[name=${q}]`).value, 10); return v > 0 ? Math.min(v, max) : 0; };
        const lis = [...ol.children];
        if (!lis.length) { err.textContent = 'Gardez au moins une tranche.'; err.hidden = false; return; }
        const ms = placer(lis.map((li) => (li.dataset.m === '' ? null : +li.dataset.m)));
        store.regler(`plan-${e.de}`, lis.map((li, i) => ({ nom: li.querySelector('[name=nom]').value.trim() || 'Tranche', h: ecrit(ms[i] + debut), quoi: li.dataset.quoi, ml: n(li, 'ml', 400), eveil: n(li, 'eveil', 720), dodo: n(li, 'dodo', 840) })));
        fermer(); dire('Journée type adaptée, pour vous deux');
      });
    },
  });
}
