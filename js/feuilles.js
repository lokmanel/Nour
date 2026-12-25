/* ==========================================================================
   Les panneaux qui montent du bas : noter un biberon, un dodo, une couche...
   Pensés pour un pouce, de nuit, avec un bébé dans l'autre bras.
   ========================================================================== */
import * as store from './store.js';
import { icone } from './icones.js';
import { fee, CLUB } from './fees.js';
import { h, TYPES, etape, ageActuel, suivi, jourActuel } from './commun.js';
import { hm, duree, MIN, deux, decaleCle, dateLongue } from './age.js';
import { trancheDe, placeDans, bonJour } from './tranches.js';
import { paillettesSur, reduit } from './magie.js';
import { URGENCE } from './contenu.js';

/* --- Le panneau ------------------------------------------------------------ */
let ouverte = null;
export const feuilleOuverte = () => !!ouverte;

export function feuille({ titre, sous = '', ou, qui, contenu, pret, apres }) {
  fermer(true);
  const retour = document.activeElement;
  const boite = document.createElement('div');
  boite.className = 'panneau';
  boite.innerHTML = `<div class="panneau__fond" data-ferme></div>
    <section class="feuille" role="dialog" aria-modal="true" aria-labelledby="feuille-titre" tabindex="-1">
      ${qui ? `<div class="feuille__fee">${fee(CLUB[qui])}</div>` : ''}
      <header class="feuille__tete"><span class="feuille__poignee"></span><div>${ou ? `<span class="etiq">${h(ou)}</span>` : ''}<h2 id="feuille-titre">${titre}</h2>${sous ? `<p>${sous}</p>` : ''}</div>
      <button class="rond" data-ferme aria-label="Fermer">${icone('fermer')}</button></header>
      <div class="feuille__corps">${contenu}</div>
    </section>`;
  document.body.append(boite);
  document.getElementById('app').inert = true;
  const f = boite.querySelector('.feuille');
  ouverte = { boite, f, retour, apres };
  boite.addEventListener('click', (e) => { if (e.target.closest('[data-ferme]')) fermer(); });
  glisser(boite, f); brancherPlaces(f);
  requestAnimationFrame(() => boite.classList.add('est-ouvert'));
  f.focus({ preventScroll: true });
  pret?.(f);
  return f;
}
export function fermer(vite) {
  if (!ouverte) return;
  const { boite, retour, apres } = ouverte;
  ouverte = null;
  document.getElementById('app').inert = false;
  boite.classList.remove('est-ouvert');
  setTimeout(() => boite.remove(), vite || reduit() ? 0 : 260);
  retour?.focus?.({ preventScroll: true });
  apres?.();
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(); });

/* Tirer le panneau vers le bas pour le fermer : il suit le doigt, résiste vers le haut. */
function glisser(boite, f) {
  const prise = f.querySelector('.feuille__tete');
  let y0 = 0, t0 = 0, dy = 0, tient = false;
  prise.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; tient = true; y0 = e.clientY; t0 = performance.now(); dy = 0; f.style.transition = 'none'; prise.setPointerCapture(e.pointerId); });
  prise.addEventListener('pointermove', (e) => { if (!tient) return; dy = e.clientY - y0; f.style.transform = `translateY(${dy > 0 ? dy : dy * 0.15}px)`; });
  const lache = () => { if (!tient) return; tient = false; f.style.transition = ''; f.style.transform = ''; if (dy > 110 || (dy > 30 && dy / (performance.now() - t0) > 0.5)) fermer(); };
  prise.addEventListener('pointerup', lache); prise.addEventListener('pointercancel', lache);
}

/* --- Bandeau de confirmation ------------------------------------------------ */
let minuterie = 0;
export function dire(texte, annuler) {
  const z = document.getElementById('dire');
  clearTimeout(minuterie);
  z.innerHTML = `<div class="dire"><span>${h(texte)}</span>${annuler ? '<button type="button">Annuler</button>' : ''}</div>`;
  z.querySelector('button')?.addEventListener('click', () => { annuler(); z.innerHTML = ''; });
  const bulle = z.firstElementChild; // on n'efface que celle-ci, pas la suivante
  minuterie = setTimeout(() => { bulle.classList.add('part'); setTimeout(() => bulle.remove(), 200); }, annuler ? 6000 : 3500);
}

/* --- Choisir l'heure --------------------------------------------------------- */
const local = (t) => { const d = new Date(t); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`; };
function heureHtml(t, nom = 'quand', label = 'Quand ?') {
  const puces = [[0, 'Maintenant'], [5, '− 5 min'], [15, '− 15 min'], [30, '− 30 min'], [60, '− 1 h']];
  return `<div class="champ" data-heure="${nom}"><span class="champ__nom" id="l-${nom}">${label}</span>
    <div class="puces puces--heure" role="group" aria-labelledby="l-${nom}">${t ? '' : puces.map(([m, x], i) => `<button type="button" class="puce" data-moins="${m}" aria-pressed="${i === 0}">${x}</button>`).join('')}<label class="heure"><span class="sr">${label} Heure précise</span><input type="datetime-local" data-t="${t || ''}" value="${local(t || Date.now())}" max="${local(Date.now() + 5 * MIN)}"></label></div></div>`;
}
function lireHeure(f, nom = 'quand') {
  const z = f.querySelector(`[data-heure="${nom}"]`);
  const champ = z.querySelector('input'), depart = champ.value, exact = +champ.dataset.t;
  let moins = z.querySelector('.puce') ? 0 : null;
  z.addEventListener('click', (e) => {
    const p = e.target.closest('[data-moins]'); if (!p) return;
    moins = +p.dataset.moins; champ.value = local(Date.now() - moins * MIN);
    z.querySelectorAll('.puce').forEach((x) => x.setAttribute('aria-pressed', x === p));
  });
  champ.addEventListener('input', () => { moins = null; z.querySelectorAll('.puce').forEach((x) => x.setAttribute('aria-pressed', 'false')); });
  return () => (moins !== null ? Date.now() - moins * MIN : exact && champ.value === depart ? exact : +new Date(champ.value) || Date.now()); // heure pas touchée : à la seconde près
}
const motHtml = (e) => `<details class="plus-mot"${e?.mot ? ' open' : ''}><summary>Ajouter un mot</summary><input class="saisie" name="mot" maxlength="200" value="${h(e?.mot)}" placeholder="Ce que l’autre doit savoir" aria-label="Un mot"></details>`;
const pied = (texte, e) => `${e ? placesHtml(e) : ''}<div class="feuille__pied">${e ? `<button type="button" class="bouton bouton--doux" data-suppr aria-label="Supprimer">${icone('poubelle')}</button>` : ''}<button type="button" class="bouton bouton--plein" data-ok>${texte}</button></div>`;

/* --- Dans quelle tranche ? ------------------------------------------------------- */
let ici = null; // la tranche d'où l'on note : { dans, nom }. Vide : la note se range à son heure.
function placesHtml(e) {
  const x = trancheDe(e); if (!x) return '';
  const puce = (l) => { const la = l === x.l, d = placeDans(l, x.j.k); return la || d ? `<button type="button" class="puce" data-place="${h(d)}" ${la ? 'data-la' : ''} aria-pressed="${la}">${h(l.nom)}</button>` : ''; };
  return `<details class="plus-mot"><summary>Changer de tranche</summary><div class="puces" role="group" aria-label="Dans quelle tranche ?">${x.j.lignes.map(puce).join('')}</div></details>`;
}
function brancherPlaces(f) { f.addEventListener('click', (e) => { const p = e.target.closest('[data-place]'); if (p) f.querySelectorAll('[data-place]').forEach((x) => x.setAttribute('aria-pressed', x === p)); }); }
const placeChoisie = () => ouverte?.f.querySelector('[data-place][aria-pressed=true]:not([data-la])')?.dataset.place;

/* --- Enregistrer --------------------------------------------------------------- */
let quandNote = () => {};
export const surNote = (fn) => { quandNote = fn; };

function garder(k, donnees, avant, depuis) {
  const id = avant?.id || store.nouvelId();
  if (depuis) paillettesSur(depuis, 20);
  const ailleurs = placeChoisie();
  const f = store.poser(id, { ...donnees, k, par: avant?.par, leve: donnees.leve ?? avant?.leve, meme: donnees.fin ? ('meme' in donnees ? donnees.meme : avant?.meme) : undefined, dans: ailleurs || (avant ? avant.dans : ici ? bonJour(ici.dans, donnees.t) : undefined) });
  fermer();
  if (navigator.vibrate) navigator.vibrate(12);
  const d = TYPES[k].dire(f);
  const la = trancheDe(f), jour = la?.j.k, hier = jour === decaleCle(jourActuel(), -1);
  const ou = la && la.l.nom !== 'En plus' ? ` dans ${la.l.nom}${la.j.auj ? '' : `, ${hier ? 'hier' : dateLongue(jour)}`}` : '';
  const phrase = ailleurs ? `Rangé${ou || ', c’est fait'}` : k === 'dodo' && !f.fin ? (avant || Date.now() - f.t >= MIN ? `Le chrono ${avant?.fin ? 'reprend' : 'tourne'}, elle dort depuis ${duree(Date.now() - f.t)}` : 'Bonne nuit, le chrono tourne') : k === 'dodo' && !avant?.fin ? `Dodo de ${duree(f.fin - f.t)}, noté${ou}` : avant ? 'C’est corrigé' : `${TYPES[k].nom}${d ? ` : ${d}` : ''}, noté${ou}`;
  dire(phrase, () => (avant ? store.restaurer(avant) : store.supprimer(id)));
  quandNote(f, !avant);
  return f;
}
function brancherSuppr(f, e) {
  f.querySelector('[data-suppr]')?.addEventListener('click', () => { store.supprimer(e.id); fermer(); dire(`${TYPES[e.k].nom} supprimé du carnet`, () => store.restaurer(e)); });
}
const avecMot = (f) => ({ mot: f.querySelector('[name=mot]')?.value.trim() });

/* --- Biberon : on règle le niveau de lait au doigt ------------------------------- */
const HAUT = 78, BAS = 232; // zone graduée dans le dessin
function noterBiberon(e, quand) {
  const mois = ageActuel().mois;
  const dernier = suivi().dernier;
  let ml = e?.ml || dernier?.ml || (mois < 1 ? 90 : 120);
  const max = Math.max(mois < 3 ? 210 : 270, Math.ceil(ml / 30) * 30);
  const y = (n) => BAS - (n / max) * (BAS - HAUT);
  const traits = Array.from({ length: max / 30 }, (_, i) => (i + 1) * 30).map((n) => `<path d="M96 ${y(n)}h16" stroke="#3d1466" stroke-width="2" stroke-linecap="round" opacity=".6"/><text x="90" y="${y(n) + 4}" text-anchor="end">${n}</text>`).join('');
  feuille({
    titre: e ? 'Corriger le biberon' : 'Un biberon', sous: 'Faites glisser le lait à la bonne hauteur', ou: ici?.nom, qui: 'lactea',
    contenu: `<div class="bibe">
        <button type="button" class="rond rond--gros" data-pas="-10" aria-label="10 ml de moins">${icone('moins')}</button>
        <div class="bibe__dessin" role="slider" tabindex="0" aria-label="Quantité bue" aria-valuemin="10" aria-valuemax="${max}">
          <svg viewBox="10 0 120 250" aria-hidden="true"><defs><clipPath id="bibe-c"><path d="M40 66h60c10 6 14 16 14 28v130c0 10-7 18-18 18H44c-11 0-18-8-18-18V94c0-12 4-22 14-28z"/></clipPath><linearGradient id="bibe-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3ec"/><stop offset="1" stop-color="#ff7fc8"/></linearGradient></defs>
            <path d="M58 34c0-8 4-9 5-17 1-7 3-12 7-12s6 5 7 12c1 8 5 9 5 17z" fill="#ffe0b8" stroke="#3d1466" stroke-width="3" stroke-linejoin="round"/>
            <path d="M40 66h60c10 6 14 16 14 28v130c0 10-7 18-18 18H44c-11 0-18-8-18-18V94c0-12 4-22 14-28z" fill="#fff"/>
            <g clip-path="url(#bibe-c)"><g class="bibe__lait"><path class="bibe__vague bibe__vague--2" d="M-110 0c18-9 36-9 55 0s36 9 55 0 36-9 55 0 36 9 55 0 36-9 55 0 36 9 55 0V260H-110z" fill="#ffb8e0"/><path class="bibe__vague" d="M-110 4c18-9 36-9 55 0s36 9 55 0 36-9 55 0 36 9 55 0 36-9 55 0 36 9 55 0V260H-110z" fill="url(#bibe-l)"/><g fill="#fff" opacity=".8"><circle cx="50" cy="34" r="3"/><circle cx="72" cy="58" r="2"/><circle cx="60" cy="84" r="2.500"/></g></g></g>
            <g class="bibe__traits">${traits}</g>
            <path d="M40 66h60c10 6 14 16 14 28v130c0 10-7 18-18 18H44c-11 0-18-8-18-18V94c0-12 4-22 14-28z" fill="none" stroke="#3d1466" stroke-width="3.400" stroke-linejoin="round"/>
            <rect x="36" y="34" width="68" height="33" rx="9" fill="#ff4fb0" stroke="#3d1466" stroke-width="3"/><path d="M50 42v17M62 42v17M74 42v17M86 42v17" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".7"/>
            <path d="M36 98v88" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>
          </svg></div>
        <button type="button" class="rond rond--gros" data-pas="10" aria-label="10 ml de plus">${icone('plus')}</button>
      </div>
      <p class="bibe__ml" aria-live="polite"><b></b> ml</p>
      ${heureHtml(e?.t || quand)}${motHtml(e)}${pied(e ? 'Corriger' : 'C’est bu, je note', e)}`,
    pret(f) {
      const zone = f.querySelector('.bibe__dessin'), lait = f.querySelector('.bibe__lait'), txt = f.querySelector('.bibe__ml b');
      const mettre = (n) => { ml = Math.max(10, Math.min(max, Math.round(n / 10) * 10)); lait.style.transform = `translateY(${y(ml)}px)`; txt.textContent = ml; zone.setAttribute('aria-valuenow', ml); zone.setAttribute('aria-valuetext', `${ml} millilitres`); };
      mettre(ml);
      const doigt = (ev) => { const r = zone.querySelector('svg').getBoundingClientRect(); mettre(((BAS - ((ev.clientY - r.top) / r.height) * 250) / (BAS - HAUT)) * max); };
      let tient = false;
      zone.addEventListener('pointerdown', (ev) => { tient = true; zone.setPointerCapture(ev.pointerId); zone.classList.add('tenu'); doigt(ev); });
      zone.addEventListener('pointermove', (ev) => tient && doigt(ev));
      const lache = () => { tient = false; zone.classList.remove('tenu'); };
      zone.addEventListener('pointerup', lache); zone.addEventListener('pointercancel', lache);
      zone.addEventListener('keydown', (ev) => { const p = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10 }[ev.key]; if (p) { ev.preventDefault(); mettre(ml + p); } });
      f.querySelectorAll('[data-pas]').forEach((b) => b.addEventListener('click', () => mettre(ml + +b.dataset.pas)));
      const t = lireHeure(f); brancherSuppr(f, e);
      f.querySelector('[data-ok]').addEventListener('click', () => garder('bib', { ml, t: t(), ...avecMot(f) }, e, zone));
    },
  });
}

/* --- Dodo --------------------------------------------------------------------- */
export function endormir(t = Date.now()) {
  const d = suivi().dort; if (d) return dire(`Elle dort déjà, le chrono tourne depuis ${hm(d.t)}`); // lancé entre-temps par l'autre parent
  ici = null; garder('dodo', { t });
}
export function reveiller(d, fin = Date.now(), avant = d) { return garder('dodo', { ...d, fin: Math.max(d.t + MIN, fin) }, avant); }
/** Elle dort encore : on oublie le réveil, le chrono continue depuis le vrai début. */
export function reprendre(d) { return garder('dodo', { ...d, fin: undefined }, d); }

/** Un dodo : son début, puis « elle dort encore » (le chrono tourne depuis ce début) ou « elle est réveillée » (on met la fin). */
function noterDodo(e, quand, jusqua) {
  const su = suivi(), enCours = !e && su.dort;
  if (e || !enCours || quand) {
    const chrono = e ? !e.fin || e.id === su.fini?.id : !enCours; // un vieux dodo, ou un deuxième en même temps, ne peut pas continuer
    let fini = e ? !!e.fin : !!quand;
    feuille({
      titre: e ? 'Corriger le dodo' : 'Un dodo', sous: chrono ? 'Chrono oublié ? Mettez l’heure du début, il continue depuis là' : '', ou: ici?.nom, qui: 'selene',
      contenu: `${heureHtml(e?.t || quand, 'quand', 'Endormie à')}
        ${chrono ? `<div class="choix" role="group" aria-label="Et maintenant ?"><button type="button" data-mode="chrono" aria-pressed="${!fini}">Elle dort encore</button><button type="button" data-mode="fini" aria-pressed="${fini}">Elle est réveillée</button></div><p class="petit" data-depuis></p>` : ''}
        <div data-fin>${heureHtml(e ? e.fin || Date.now() : jusqua || 0, 'fin', 'Réveillée à')}</div>${motHtml(e)}${pied('', e)}`,
      pret(f) {
        const ok = f.querySelector('[data-ok]'), t = lireHeure(f), fin = lireHeure(f, 'fin'); brancherSuppr(f, e);
        const debut = () => Math.min(t(), Date.now());
        const montrer = () => {
          f.querySelector('[data-fin]').hidden = !fini;
          f.querySelectorAll('[data-mode]').forEach((x) => x.setAttribute('aria-pressed', (x.dataset.mode === 'fini') === fini));
          const d = f.querySelector('[data-depuis]'); if (d) { d.hidden = fini; d.innerHTML = `Le chrono affichera <b>${duree(Date.now() - debut())}</b>.`; }
          ok.textContent = fini ? (e ? 'Corriger' : 'Noter ce dodo') : e ? 'Continuer le chrono' : 'Lancer le chrono';
        };
        f.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
          fini = b.dataset.mode === 'fini';
          if (fini) f.querySelector('[data-heure=quand] [data-moins="0"][aria-pressed=true]') && f.querySelector('[data-heure=quand] [data-moins="60"]').click();
          montrer();
        }));
        f.querySelector('[data-heure=quand]').addEventListener('click', () => montrer()); f.querySelector('[data-heure=quand]').addEventListener('input', () => montrer());
        montrer();
        ok.addEventListener('click', () => {
          const de = fini ? t() : debut(), a = fini ? fin() : undefined;
          if (fini && a <= de) return dire('Le réveil doit être après l’endormissement');
          if (!fini && Date.now() - de > 16 * 60 * MIN) return dire('Vérifiez l’heure du début');
          if (!fini && (!e || e.fin) && store.evenements('dodo').some((x) => x.id !== e?.id && x.t > de)) return dire('Un autre dodo est noté après : mettez l’heure du réveil');
          garder('dodo', { t: de, fin: a, ...avecMot(f) }, e, ok);
        });
      },
    });
    return;
  }
  feuille({
    titre: 'Elle dort', sous: `Depuis ${hm(enCours.t)}, soit ${duree(Date.now() - enCours.t)}`, qui: 'selene',
    contenu: `${heureHtml(0, 'quand', 'Réveillée à')}<button type="button" class="lien" data-corrige>Corriger l’heure du début</button>${pied('Elle est réveillée')}`,
    pret(f) {
      const t = lireHeure(f);
      f.querySelector('[data-ok]').addEventListener('click', (ev) => garder('dodo', { ...enCours, fin: Math.max(enCours.t + MIN, t()) }, enCours, ev.currentTarget));
      f.querySelector('[data-corrige]').addEventListener('click', () => noterDodo(enCours));
    },
  });
}

/* --- Éveil : on corrige son début, le chrono suit ---------------------------------- */
/** r : la tranche. a : la note qui la porte, si aucun dodo ne dit quand elle s'est réveillée.
    Tant qu'aucun repas ne suit, cet éveil peut aussi compter dans la tranche du dodo d'avant. */
export function noterEveil(r, nom, a) {
  ici = null;
  const apres = r.apres, debut = apres ? apres.vers : r.reveil, suite = !apres && r.dodos.find((d) => !d.suite), source = store.lireFiche((apres?.e || r.issu)?.id);
  const autre = !apres && source && !r.repas.length && !r.plus && trancheDe(source)?.l, choix = apres ? [[1, nom], [0, 'La tranche suivante']] : autre && autre.nom !== nom ? [[1, autre.nom], [0, nom]] : null;
  feuille({
    titre: 'Son éveil', sous: suite ? `De ${hm(debut)} à ${hm(suite.de)}` : r.eveilEnCours ? 'Le chrono continue depuis cette heure' : '', ou: nom, qui: 'solea',
    contenu: `${choix ? `<div class="champ"><span class="champ__nom" id="l-ou">Compter cet éveil dans</span><div class="choix" role="group" aria-labelledby="l-ou">${choix.map(([m, x]) => `<button type="button" data-meme="${m}" aria-pressed="${!!m === !!apres}">${h(x)}</button>`).join('')}</div></div>` : ''}${heureHtml(debut, 'quand', 'Réveillée à')}${r.eveilEnCours ? '<p class="petit" data-depuis></p>' : ''}
      ${suite ? '<button type="button" class="lien" data-dodo>Changer l’heure où elle s’est endormie</button>' : ''}${pied(r.eveilEnCours ? 'Continuer le chrono' : 'Corriger')}`,
    pret(f) {
      const t = lireHeure(f), d = f.querySelector('[data-depuis]'), montrer = () => { if (d) d.innerHTML = `Le chrono affichera <b>${duree(Math.max(0, Date.now() - t()))}</b>.`; };
      f.querySelector('[data-heure]').addEventListener('input', montrer); montrer();
      f.querySelector('[data-dodo]')?.addEventListener('click', () => noter('dodo', suite.e));
      let meme = !!apres; f.querySelectorAll('[data-meme]').forEach((b) => b.addEventListener('click', () => { meme = b.dataset.meme === '1'; f.querySelectorAll('[data-meme]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
      f.querySelector('[data-ok]').addEventListener('click', (ev) => {
        const q = t();
        if (q > Date.now() + MIN) return dire('Cette heure n’est pas encore passée');
        if (suite && q >= suite.de) return dire(`Elle s’est endormie à ${hm(suite.de)} : mettez une heure avant`);
        if (source && q <= source.t) return dire(`Elle s’est endormie à ${hm(source.t)} : mettez une heure après`);
        if (source) reveiller({ ...source, meme: meme ? 1 : undefined }, q, source); else if (a) garder(a.k, { ...a, leve: q }, a, ev.currentTarget);
        dire(meme !== !!apres ? (meme ? `Éveil compté dans ${choix[0][1]}` : 'Éveil compté dans la tranche suivante') : r.eveilEnCours ? `Éveillée depuis ${duree(Math.max(0, Date.now() - q))}, le chrono continue` : 'C’est corrigé', () => store.restaurer(source || a));
      });
    },
  });
}

/* --- Couche --------------------------------------------------------------------- */
function noterCouche(e, quand) {
  const b = (cle, txt, on) => `<button type="button" class="gros-choix" data-c="${cle}" ${e ? `aria-pressed="${on}"` : ''}>${icone('couche')}<span>${txt}</span></button>`;
  feuille({
    titre: e ? 'Corriger la couche' : 'Une couche', sous: e ? '' : 'Un toucher et c’est noté', ou: ici?.nom, qui: 'ondine',
    contenu: `${heureHtml(e?.t || quand)}${motHtml(e)}<div class="gros-choix-rang">${b('pipi', 'Pipi', e?.pipi && !e?.selles)}${b('selles', 'Selles', e?.selles && !e?.pipi)}${b('deux', 'Les deux', e?.pipi && e?.selles)}</div>${e ? pied('Garder tel quel', e) : ''}`,
    pret(f) {
      const t = lireHeure(f); brancherSuppr(f, e);
      const note = (c, d) => garder('couche', { t: t(), pipi: c !== 'selles' ? 1 : undefined, selles: c !== 'pipi' ? 1 : undefined, ...avecMot(f) }, e, d);
      f.querySelectorAll('[data-c]').forEach((x) => x.addEventListener('click', () => note(x.dataset.c, x)));
      f.querySelector('[data-ok]')?.addEventListener('click', (ev) => note(e.pipi && e.selles ? 'deux' : e.selles ? 'selles' : 'pipi', ev.currentTarget));
    },
  });
}

/* --- Les autres gestes ------------------------------------------------------------ */
const puces = (nom, liste, val) => `<div class="puces" role="group" data-puces="${nom}">${liste.map(([v, x]) => `<button type="button" class="puce" data-v="${h(v)}" aria-pressed="${String(v) === String(val)}">${h(x)}</button>`).join('')}</div>`;
function lirePuces(f, nom, val) { const z = f.querySelector(`[data-puces="${nom}"]`); let v = val; z?.addEventListener('click', (e) => { const p = e.target.closest('[data-v]'); if (!p) return; v = p.dataset.v; z.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === p)); }); return () => v; }
const champ = (nom, label, val, attrs = '') => `<label class="champ"><span class="champ__nom">${label}</span><input class="saisie" name="${nom}" value="${h(val)}" ${attrs}></label>`;
const nombre = (x) => { const n = parseFloat(String(x || '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : undefined; };

const AUTRES = {
  repas: { titre: 'Un repas', sous: 'Ce qu’elle a goûté', html: (e) => `${champ('quoi', 'Quoi ?', e?.quoi, 'maxlength="80" placeholder="Purée de carotte" enterkeyhint="done"')}${puces('combien', [['juste goûté', 'Juste goûté'], ['un peu', 'Un peu'], ['bien mangé', 'Bien mangé']], e?.combien)}<label class="coche"><input type="checkbox" name="reaction" ${e?.reaction ? 'checked' : ''}><span>Réaction à surveiller (rougeur, vomissement…)</span></label>`, lire: (f, l) => ({ quoi: f.querySelector('[name=quoi]').value.trim() || 'Repas', combien: l.combien(), reaction: f.querySelector('[name=reaction]').checked ? 1 : undefined }), puces: ['combien'] },
  ventre: { titre: 'Sur le ventre', sous: 'Éveillée, sous vos yeux', html: (e) => puces('min', [[2, '2 min'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [20, '20 min']], e?.min || 5), lire: (f, l) => ({ min: +l.min() }), puces: ['min'], defaut: { min: 5 } },
  bain: { titre: 'Le bain', sous: 'Autour de 37 °C, jamais seule', html: () => '', lire: () => ({}) },
  vitd: { titre: 'Vitamine D', sous: 'Une fois par jour, la dose de votre ordonnance', html: () => { const v = store.evenements('vitd').pop(); return v ? `<p class="info">Dernière prise : ${new Date(v.t).toLocaleDateString('fr-FR', { weekday: 'long' })} à ${hm(v.t)}${v.par ? `, par ${h(v.par)}` : ''}</p>` : ''; }, lire: () => ({}) },
  med: { titre: 'Un médicament', sous: 'Ce qui a été donné, et quand', html: (e) => { const l = store.evenements('med').slice(-6).reverse(); const noms = [...new Set(l.map((x) => x.nom))]; return `${!e && l[0] ? `<p class="info">Dernière prise : ${h(l[0].nom)} il y a ${duree(Date.now() - l[0].t)}${l[0].par ? `, par ${h(l[0].par)}` : ''}</p>` : ''}${champ('nom', 'Lequel ?', e?.nom || '', `maxlength="60" list="meds" placeholder="Nom sur la boîte"`)}<datalist id="meds">${noms.map((n) => `<option value="${h(n)}">`).join('')}</datalist>${champ('dose', 'Dose donnée', e?.dose, 'maxlength="40" placeholder="Dose de l’ordonnance"')}`; }, lire: (f) => { const nom = f.querySelector('[name=nom]').value.trim(); if (!nom) throw new Error('Indiquez le nom du médicament'); return { nom, dose: f.querySelector('[name=dose]').value.trim() }; } },
  temp: { titre: 'Température', sous: 'Chez un bébé, on se fie à la mesure rectale', html: (e) => `<div class="pas"><button type="button" class="rond rond--gros" data-t="-1" aria-label="Moins 0,1 degré">${icone('moins')}</button><label class="pas__val"><span class="sr">Température en degrés</span><input name="c" inputmode="decimal" value="${String((e?.c || 37).toFixed(1)).replace('.', ',')}"> °C</label><button type="button" class="rond rond--gros" data-t="1" aria-label="Plus 0,1 degré">${icone('plus')}</button></div>`,
    pret: (f) => { const c = f.querySelector('[name=c]'); f.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { c.value = ((nombre(c.value) || 37) + b.dataset.t / 10).toFixed(1).replace('.', ','); })); },
    lire: (f) => { const c = nombre(f.querySelector('[name=c]').value); if (!c || c < 33 || c > 43) throw new Error('Vérifiez la température'); return { c }; } },
  poids: { titre: 'Poids et taille', sous: 'À la pesée ou chez le médecin', html: (e) => `<div class="deux">${champ('kg', 'Poids (kg)', e?.kg ? String(e.kg).replace('.', ',') : '', 'inputmode="decimal" placeholder="4,85"')}${champ('cm', 'Taille (cm)', e?.cm ? String(e.cm).replace('.', ',') : '', 'inputmode="decimal" placeholder="56"')}</div>`, lire: (f) => { const kg = nombre(f.querySelector('[name=kg]').value), cm = nombre(f.querySelector('[name=cm]').value); if (!kg && !cm) throw new Error('Indiquez un poids ou une taille'); if (kg > 40) throw new Error('Le poids se note en kilos, par exemple 4,85'); return { kg, cm }; } },
  note: { titre: 'Un petit mot', sous: 'Pour l’autre, ou pour s’en souvenir', html: (e) => `<label class="champ"><span class="sr">Votre mot</span><textarea class="saisie" name="txt" rows="4" maxlength="600" placeholder="Elle a ri pour la première fois en voyant le chat…">${h(e?.mot)}</textarea></label>`, lire: (f) => { const mot = f.querySelector('[name=txt]').value.trim(); if (!mot) throw new Error('Écrivez quelques mots'); return { mot }; }, sansMot: true },
};
/** e : la fiche à corriger. quand, jusqua : heures proposées pour compléter un moment passé. lieu : la tranche choisie, { dans, nom }. */
export function noter(k, e, quand, jusqua, lieu) {
  ici = lieu?.dans ? lieu : null;
  if (k === 'bib') return noterBiberon(e, quand);
  if (k === 'dodo') return noterDodo(e, quand, jusqua);
  if (k === 'couche') return noterCouche(e, quand);
  const a = AUTRES[k];
  feuille({
    titre: a.titre, sous: a.sous, ou: ici?.nom, qui: TYPES[k].fee,
    contenu: `${a.html(e)}${heureHtml(e?.t || quand)}${a.sansMot ? '' : motHtml(e)}${pied(e ? 'Corriger' : 'Noter', e)}`,
    pret(f) {
      a.pret?.(f);
      const l = {}; (a.puces || []).forEach((n) => { l[n] = lirePuces(f, n, e?.[n] ?? a.defaut?.[n]); });
      const t = lireHeure(f); brancherSuppr(f, e);
      f.querySelector('[data-ok]').addEventListener('click', (ev) => {
        try {
          const d = a.lire(f, l);
          const g = garder(k, { ...(a.sansMot ? {} : avecMot(f)), ...d, t: t() }, e, ev.currentTarget);
          if (k === 'temp' && g.c >= 38) fievre(g.c);
        } catch (x) { dire(x.message); }
      });
    },
  });
}

/* --- Quand appeler -------------------------------------------------------------------- */
const appels = `<div class="appels"><a class="bouton bouton--alerte" href="tel:15">${icone('tel')} Appeler le 15</a><a class="bouton bouton--contour" href="tel:0800003456">${icone('tel')} Allô Parents Bébé, 0 800 00 34 56</a></div>`;
export function urgence() {
  const petit = ageActuel().mois < 3;
  feuille({
    titre: 'Quand appeler ?', sous: 'Dans le doute, on appelle. Personne ne vous en voudra.',
    contenu: `<h3 class="ss-titre">Le 15, tout de suite</h3><ul class="liste liste--alerte">${URGENCE.quinze.map((x) => `<li>${x}</li>`).join('')}</ul>
      <h3 class="ss-titre">Le médecin, dans la journée</h3><ul class="liste">${petit ? '<li><b>Fièvre à 38 °C ou plus : avant 3 mois, sans attendre, même sans autre signe. Si le médecin n’est pas disponible, les urgences pédiatriques.</b></li>' : '<li>Fièvre qui dure ou qui dépasse 40 °C, ou enfant abattu</li>'}${URGENCE.medecin.map((x) => `<li>${x}</li>`).join('')}</ul>
      <div class="encart encart--prune"><b>On ne secoue jamais un bébé, même pour jouer.</b> Si les pleurs deviennent trop durs : on la pose sur le dos dans son lit, on sort de la pièce quelques minutes, et on se relaie. Ça arrive à tous les parents.</div>${appels}
      <p class="petit">Allô Parents Bébé : ligne d’écoute gratuite et anonyme, en journée et en semaine.</p>`,
  });
}
function fievre(c) {
  const petit = ageActuel().mois < 3;
  setTimeout(() => feuille({
    titre: `${c.toFixed(1).replace('.', ',')} °C : c’est de la fièvre`,
    contenu: petit
      ? `<div class="encart encart--alerte"><b>Avant 3 mois, une fièvre se montre à un médecin sans attendre</b>, même si elle semble aller bien. Pas de rendez-vous rapide ? Les urgences pédiatriques, ou le 15 pour être guidés.</div>${appels}`
      : `<div class="encart encart--soleil"><b>Découvrez-la, proposez souvent à boire, surveillez son comportement.</b> Voyez un médecin si la fièvre dure, dépasse 40 °C, ou si elle est abattue, refuse de boire ou respire mal.</div>${appels}`,
  }), 350);
}
export { champ, puces, lirePuces, heureHtml, lireHeure, etape };
