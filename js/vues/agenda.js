/* L'agenda : la journée de bébé, et celle de chaque parent à côté. */
import * as store from '../store.js';
import { icone } from '../icones.js';
import { h, s, sonNom, jourActuel } from '../commun.js';
import { deCle, decaleCle, journee, MIN, dateLongue, dateCourte } from '../age.js';
import { feuille, fermer, dire } from '../feuilles.js';
import * as A from '../agenda.js';
import { ligneAvis } from './avis.js';
import { colonneReelle, evolution, voirJusqua } from './reel.js';

const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], NOMS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const maj = (t) => t.replace(/^./, (c) => c.toUpperCase());
const ton = (qui) => (qui === 'deux' ? 'deux' : A.parents().indexOf(qui) === 1 ? 'b' : 'a');
const plage = (x) => `${A.heure(x.de)} – ${A.heure(x.a)}`;
const quels = (j) => (j.length === 7 ? 'tous les jours' : j.join() === '1,2,3,4,5' ? 'du lundi au vendredi' : j.join() === '6,7' ? 'le week-end' : `le ${j.map((x) => NOMS[x - 1]).join(', ').replace(/, ([^,]*)$/, ' et $1')}`);
const pour = (qui) => (qui === 'deux' ? 'Vous deux' : qui);
let jour = null; // le jour affiché
export const jourVu = () => jour || jourActuel();
export const voir = (k) => { jour = k; };
let mode = 'jour'; // la page du jour, ou son évolution
export const montrer = (m) => { mode = m; if (m === 'evo') voirJusqua(null); };

/* --- La page du jour --------------------------------------------------------------- */
const PLEIN = 1440;
let zero = 420, PJ = 0.6, PN = 0.36; // l'heure en haut de la page, et la hauteur d'une minute le jour, puis après minuit
/** Toute la journée tient sur un écran, sans que les créneaux d'une heure deviennent illisibles. */
function regler() {
  zero = A.aube(); const dispo = innerHeight - 200, jours = PLEIN - zero;
  PJ = Math.min(42, Math.max(33, (dispo * 60) / (jours + zero * 0.58))) / 60; PN = PJ * 0.58;
}
const y = (m) => Math.round(m <= PLEIN ? (m - zero) * PJ : (PLEIN - zero) * PJ + (m - PLEIN) * PN);
const place = (x) => `top:${y(x.de)}px;height:${Math.max(y(x.a) - y(x.de) - 2, 16)}px`;
/** Deux créneaux en même temps chez le même parent se partagent la colonne. */
function couloirs(l) {
  const r = []; let paquet = [], fin = -1;
  const ranger = () => { const n = Math.max(0, ...paquet.map((x) => x.c)) + 1; paquet.forEach((x) => r.push({ ...x, n })); paquet = []; };
  for (const x of l) {
    if (x.de >= fin) ranger();
    let c = 0; while (paquet.some((p) => p.c === c && p.a > x.de)) c++;
    paquet.push({ ...x, c }); fin = Math.max(paquet.length > 1 ? fin : 0, x.a);
  }
  ranger(); return r;
}
const ico = (x) => icone(x.source === 'google' && x.quoi === 'google' ? 'calendrier' : A.QUOI[x.quoi]?.ico || 'etoile');
function bloc(x) {
  const px = y(x.a) - y(x.de), taille = px < 31 ? 'petit' : px < 45 ? 'moyen' : 'grand';
  return `<button class="ag__b ag__b--${ton(x.qui)} ag__b--${taille}" style="${place(x)};left:${(x.c * 100) / x.n}%;width:calc(${100 / x.n}% - 2px)" data-a="agd:${x.k}:${h(x.cle)}" aria-label="${h(pour(x.qui))} : ${h(x.nom)}, ${A.heure(x.debut)} – ${A.heure(x.a)}">${taille === 'grand' && x.n === 1 && px > (x.nom.length < 12 ? 62 : 84) ? ico(x) : ''}<b>${h(x.nom)}</b>${taille !== 'petit' ? `<small>${A.heure(x.debut)}</small>` : ''}</button>`;
}
/** Ses tranches prévues. La nuit qui déborde sur le matin est là deux fois : sa fin en haut de la page, son début en bas. */
function bebe(moments) {
  const l = A.morceaux(moments, zero);
  return moments.flatMap((m) => [true, false].map((suite) => {
    const p = l.filter((x) => x.i === m.i && x.suite === suite); if (!p.length) return '';
    const de = p[0].de, a = p.at(-1).a, coupe = y(p.find((x) => x.sorte === 'dodo')?.de ?? a) - y(de), fin = y(a) - y(de) - 2;
    return `<button class="ag__n${suite ? ' ag__n--suite' : ''}" style="top:${y(de)}px;height:${fin}px;--c:${coupe}px" data-a="agd-moment:${m.i}" aria-label="${h(m.nom)}, prévu vers ${A.heure(m.de)}">${fin < 16 ? '' : `<b>${h(m.nom)}${fin < 31 && !suite ? ` <span>${A.heure(m.de)}</span>` : ''}</b>`}${fin < 31 ? '' : `<small>${suite ? `jusqu’à ${A.heure(a)}` : A.heure(m.de)}</small>`}</button>`;
  })).join('');
}
function page(k, moments, items) {
  const [p, q] = A.parents(), la = (Date.now() - new Date(deCle(k).setHours(0, 0, 0, 0))) / MIN;
  const col = (qui) => couloirs(items.filter((x) => A.aLui(x, qui))).map(bloc).join('');
  return `<div class="ag" role="group" aria-label="La journée, heure par heure">
    <div class="ag__tete"><button class="ag__plus" data-a="agd-plus" aria-label="Ajouter un créneau">${icone('plus')}</button><b class="ag__t--n">${h(sonNom().length > 16 ? 'Bébé' : sonNom())}</b><b class="ag__t--a">${h(p)}</b><b class="ag__t--b">${h(q)}</b><small>Prévu</small><small>Réel</small></div>
    <div class="ag__corps" style="height:${y(zero + PLEIN)}px">
      ${Array.from({ length: 24 }, (_, i) => zero / 60 + i).filter((x) => (x < 24 ? x === zero / 60 || x % 2 === 0 : (x - 24) % 3 === 0)).map((x) => `<span class="ag__h ${x === 24 ? 'ag__h--minuit' : ''}" style="top:${y(x * 60)}px">${x % 24}&nbsp;h</span>`).join('')}
      <div class="ag__c">${bebe(moments)}</div><div class="ag__c">${colonneReelle(k, y)}</div><div class="ag__c">${col(p)}</div><div class="ag__c">${col(q)}</div>
      ${k === jourActuel() ? `<i class="ag__la" style="top:${y(la)}px"></i>` : ''}
    </div></div>`;
}

const bilanDe = (lundi, qui) => { const t = A.semaine(lundi, qui), l = []; if (t.sport) l.push(`${s(t.sport.fois, 'séance')} de sport`); if (t.travail) l.push(`${A.long(t.travail.min)} de travail`); if (t.moi) l.push(`${A.long(t.moi.min)} pour soi`); if (t.google || t.rdv || t.autre) { const n = [t.google, t.rdv, t.autre].reduce((m, x) => m + (x?.fois || 0), 0); l.push(s(n, 'autre créneau', 'autres créneaux')); } return l.join(', '); };

const bascule = () => `<div class="choix" role="group" aria-label="Que voir ?"><button data-a="agd-mode:jour" aria-pressed="${mode === 'jour'}">La journée</button><button data-a="agd-mode:evo" aria-pressed="${mode === 'evo'}">Son évolution</button></div>`;
export function agenda() {
  regler(); if (mode === 'evo') return bascule() + evolution(zero);
  const k = jourVu(), auj = jourActuel(), lundi = A.lundiDe(k), { moments, jours } = A.habitudes(), { items, entiers } = A.pageDu(k), deA = `de ${A.heure(zero)} à ${A.heure(zero)}`, pris = A.tousPris(items);
  const relies = A.parents().filter((x) => A.adresse(x));
  const strip = Array.from({ length: 7 }, (_, i) => { const j = decaleCle(lundi, i), l = A.pageDu(j), tout = [...l.items, ...l.entiers]; return `<button data-a="agd-jour:${j}" aria-pressed="${j === k}" ${j === auj ? 'aria-current="date"' : ''} aria-label="${dateLongue(j)}"><small>${LETTRES[i]}</small><b>${deCle(j).getDate()}</b><span>${A.parents().map((x, n) => `<i class="${tout.some((y) => A.aLui(y, x)) ? `on-${n ? 'b' : 'a'}` : ''}"></i>`).join('')}</span></button>`; }).join('');
  return `${bascule()}<section class="bloc"><div class="jour"><button class="rond" data-a="agd-jour:${decaleCle(k, -7)}" aria-label="Semaine précédente">${icone('gauche')}</button><div><h2>${maj(dateLongue(k))}</h2><p>${maj(k === auj ? `aujourd’hui, ${deA}` : deA)}</p></div><button class="rond" data-a="agd-jour:${decaleCle(k, 7)}" aria-label="Semaine suivante">${icone('chevron')}</button></div>
      <div class="sem" role="group" aria-label="Choisir un jour">${strip}</div></section>
    ${entiers.length ? `<div class="puces">${entiers.map((x) => `<button class="puce puce--${ton(x.qui)}" data-a="agd:${k}:${h(x.cle)}">${h(x.nom)}</button>`).join('')}</div>` : ''}
    ${pris.length ? `<p class="info">Vous êtes pris tous les deux ${pris.map((x) => `de ${A.heure(x.de)} à ${A.heure(x.a)}`).join(' et ')}. Qui garde ${h(sonNom())} ?</p>` : ''}
    ${page(k, moments, items)}
    <button class="bouton bouton--doux bouton--large" data-a="agd-plus">${icone('plus')} Ajouter un créneau</button>
    <p class="petit">Prévu : ${jours ? `son rythme habituel, d’après ${jours > 1 ? `ses ${jours} derniers jours notés` : 'hier'}` : 'une heure moyenne pour son âge, en attendant quelques jours notés'}. Réel : ce que vous avez noté. Jaune : éveillée. Violet : elle dort.</p>
    ${A.parents().map((x) => [x, bilanDe(lundi, x)]).some(([, t]) => t) ? `<section class="bloc"><h2>La semaine en bref</h2><div class="carte"><dl class="brefs">${A.parents().map((x) => `<div><dt class="ag__t--${ton(x)}">${h(x)}</dt><dd>${bilanDe(lundi, x) || 'rien pour l’instant'}</dd></div>`).join('')}</dl></div></section>` : ''}
    <div class="lignes">${ligneAvis()}<button class="ligne" data-a="agd-proposer">${icone('baguette')}<span><b>Proposer ma semaine</b><small>Recalculée sur son rythme du moment</small></span>${icone('chevron', 'ico--p')}</button>
      <button class="ligne" data-a="agd-relier">${icone('calendrier')}<span><b>Google Agenda</b><small>${relies.length ? `Relié pour ${h(relies.join(' et '))}` : 'Voir ici vos agendas, à tous les deux'}</small></span>${icone('chevron', 'ico--p')}</button></div>`;
}

/** Une ligne sur l'accueil : ce qui vient aujourd'hui pour les parents. */
export function agendaDuJour() {
  const auj = jourActuel(), t = (Date.now() - new Date(deCle(auj).setHours(0, 0, 0, 0))) / MIN, { items } = A.pageDu(auj), suite = items.filter((x) => x.a > t);
  const rien = !items.length && !A.creneaux().length && !Object.keys(A.google().qui).length;
  const mot = rien ? `La journée de ${h(sonNom())}, et la vôtre à côté` : suite.length ? suite.slice(0, 2).map((x) => `${h(x.nom)}, ${x.de <= t ? `jusqu’à ${A.heure(x.a)}` : A.heure(x.debut)} (${h(pour(x.qui).toLowerCase() === 'vous deux' ? 'à deux' : x.qui)})`).join('<br>') : 'Plus rien aujourd’hui';
  return `<button class="ligne ligne--carte" data-a="agenda">${icone('calendrier')}<span><b>Agenda</b><small>${mot}</small></span>${icone('chevron', 'ico--p')}</button>`;
}

/* --- Ajouter ou modifier un créneau ------------------------------------------------------ */
const puces = (nom, l, choisi) => `<div class="puces" data-choix="${nom}">${l.map(([v, t]) => `<button type="button" class="puce" data-v="${h(v)}" aria-pressed="${v === choisi}">${h(t)}</button>`).join('')}</div>`;
function choix(f, nom, change) { const z = f.querySelector(`[data-choix="${nom}"]`); z?.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; z.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); change?.(b.dataset.v); }); return () => z?.querySelector('[aria-pressed=true]')?.dataset.v; }
const joursHtml = (j) => `<div class="sept" role="group" aria-label="Quels jours ?">${LETTRES.map((l, i) => `<button type="button" data-j="${i + 1}" aria-pressed="${j.includes(i + 1)}" aria-label="${NOMS[i]}">${l}</button>`).join('')}</div>`;
function lireJours(f, change) { const z = f.querySelector('.sept'); z.addEventListener('click', (e) => { const b = e.target.closest('[data-j]'); if (b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); change?.(); } }); return { lire: () => [...z.querySelectorAll('[aria-pressed=true]')].map((b) => +b.dataset.j), mettre: (j) => z.querySelectorAll('[data-j]').forEach((b) => b.setAttribute('aria-pressed', j.includes(+b.dataset.j))) }; }

export function editer(fiche, { k = jourVu(), de, a } = {}) {
  const e = fiche, { moments } = A.habitudes(), q0 = e?.quoi || 'sport', x0 = A.QUOI[q0];
  let quoi = q0, touche = !!e || de !== undefined, unique = !!e?.le;
  const d0 = e?.de ?? de ?? 7 * 60, a0 = e?.a ?? a ?? d0 + x0.dure;
  const moment = (m) => `<li><b>${h(m.nom)}</b><button type="button" class="mom mom--eveil" data-de="${m.de % 1440}" data-a="${m.dodo % 1440}" aria-label="${h(m.nom)}, éveillée à ${A.heure(m.de)}">${icone('vitd')}${A.heure(m.de)}</button><button type="button" class="mom mom--dodo" data-de="${(m.dodo + 10) % 1440}" data-a="${m.fin % 1440}" aria-label="${h(m.nom)}, dodo à ${A.heure(m.dodo)}">${icone('dodo')}${A.heure(m.dodo)}</button></li>`;
  feuille({
    titre: e ? 'Modifier le créneau' : 'Un créneau', sous: 'Visible sur vos deux téléphones', qui: 'solea',
    contenu: `<div class="champ"><span class="champ__nom">Quoi ?</span>${puces('quoi', Object.entries(A.QUOI).map(([v, x]) => [v, x.nom]), q0)}</div>
      <input class="saisie" name="nom" maxlength="40" value="${h(e?.nom)}" placeholder="Son nom, si vous voulez" aria-label="Nom du créneau" enterkeyhint="done">
      <div class="champ"><span class="champ__nom">Qui ?</span>${puces('qui', [...A.parents().map((x) => [x, x]), ['deux', 'Nous deux']], e?.qui || A.moi())}</div>
      <div class="champ"><span class="champ__nom">Sur quelle tranche ?</span><ul class="moms">${moments.map(moment).join('')}</ul></div>
      <div class="deux"><label class="champ"><span class="champ__nom">De</span><input class="saisie" type="time" name="de" step="300" value="${A.ecrit(d0)}"></label><label class="champ"><span class="champ__nom">À</span><input class="saisie" type="time" name="a" step="300" value="${A.ecrit(a0)}"></label></div>
      <p class="info agd-ou" aria-live="polite"></p>
      <div class="champ"><div class="choix" role="group" aria-label="Quand ?" data-choix="quand"><button type="button" data-v="sem" aria-pressed="${!unique}">Chaque semaine</button><button type="button" data-v="une" aria-pressed="${unique}">Une seule fois</button></div>
        <div data-sem>${joursHtml(e?.jours || x0.jours || [A.jourSemaine(k)])}</div><input class="saisie" type="date" name="le" value="${e?.le || (d0 < A.aube() ? decaleCle(k, 1) : k)}" aria-label="Quel jour ?"></div>
      <input class="saisie" name="mot" maxlength="200" value="${h(e?.mot)}" placeholder="Lieu ou petit mot" aria-label="Lieu ou petit mot">
      <p class="erreur" role="alert" hidden></p>
      <div class="feuille__pied">${e ? `<button type="button" class="bouton bouton--doux" data-suppr aria-label="Supprimer">${icone('poubelle')}</button>` : ''}<button type="button" class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret(f) {
      const cDe = f.querySelector('[name=de]'), cA = f.querySelector('[name=a]'), err = f.querySelector('.erreur'), ou = f.querySelector('.agd-ou'), cLe = f.querySelector('[name=le]'), nuit = () => A.lu(cDe.value) !== null && A.lu(cDe.value) < A.aube();
      const lieu = () => { const u = A.lu(cDe.value), v = A.lu(cA.value); ou.textContent = u === null || v === null ? '' : [A.ouCa(u, v <= u ? 1440 : v, moments), nuit() && `avant ${A.heure(A.aube())}, il s’affiche à la fin de la journée d’avant`].filter(Boolean).join('. ').replace('. avant', '. Avant'); ou.hidden = !ou.textContent; };
      const mode = () => { f.querySelector('[data-sem]').hidden = unique; f.querySelector('[name=le]').hidden = !unique; };
      const js = lireJours(f), qui = choix(f, 'qui');
      const lQuand = choix(f, 'quand', (v) => { unique = v === 'une'; mode(); });
      choix(f, 'quoi', (v) => {
        quoi = v; const x = A.QUOI[v]; if (e) return;
        unique = !x.jours; f.querySelectorAll('[data-choix=quand] [data-v]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.v === 'une') === unique)); mode(); if (x.jours) js.mettre(x.jours);
        if (v === 'deux') f.querySelector('[data-choix=qui] [data-v=deux]').click();
        if (!touche) { cA.value = A.ecrit(A.lu(cDe.value) + x.dure); lieu(); }
      });
      f.querySelector('.moms').addEventListener('click', (ev) => {
        const b = ev.target.closest('.mom'); if (!b) return;
        f.querySelectorAll('.mom').forEach((x) => x.setAttribute('aria-pressed', x === b));
        const u = +b.dataset.de, v = +b.dataset.a; cDe.value = A.ecrit(u); cA.value = A.ecrit(quoi === 'travail' ? v : u + A.QUOI[quoi].dure); touche = true; lieu();
        if (!e && cLe.value === (nuit() ? k : decaleCle(k, 1))) cLe.value = nuit() ? decaleCle(k, 1) : k; // la nuit de ce jour, c'est déjà demain au calendrier
      });
      let ecart = A.lu(cA.value) - A.lu(cDe.value);
      cDe.addEventListener('change', () => { const u = A.lu(cDe.value); if (u !== null && ecart > 0) cA.value = A.ecrit(u + ecart); lieu(); });
      cA.addEventListener('change', () => { touche = true; ecart = A.lu(cA.value) - A.lu(cDe.value); lieu(); });
      mode(); lieu();
      f.querySelector('[data-suppr]')?.addEventListener('click', () => { store.supprimer(e.id); fermer(); dire('Créneau supprimé', () => store.restaurer(e)); });
      f.querySelector('[data-ok]').addEventListener('click', () => {
        const u = A.lu(cDe.value), v = A.lu(cA.value), j = js.lire(), le = f.querySelector('[name=le]').value, non = (t) => { err.textContent = t; err.hidden = false; };
        if (u === null || v === null) return non('Mettez une heure de début et de fin.');
        if (u === v) return non('Le début et la fin sont à la même heure.');
        if (lQuand() === 'une' ? !le : !j.length) return non('Choisissez au moins un jour.');
        store.poser(e?.id || A.nouveauCreneau(), { quoi, qui: qui(), nom: f.querySelector('[name=nom]').value.trim(), mot: f.querySelector('[name=mot]').value.trim(), de: u, a: v, prop: e?.prop, ...(unique ? { le } : { jours: j, sauf: e?.sauf }) });
        if (unique) voir(journee(+new Date(`${le}T${cDe.value}`), A.aube() / 60)); fermer(); dire('C’est dans l’agenda, pour vous deux');
      });
    },
  });
}

/* --- Le détail d'un créneau ------------------------------------------------------------------ */
const lien = (url, texte, cl = 'contour') => `<a class="bouton bouton--${cl} bouton--large" href="${h(url)}" target="_blank" rel="noopener">${icone('calendrier')} ${texte}</a>`;
export function detail(k, id, { rdv }) {
  const { items, entiers } = A.duJour(k), x = [...items, ...entiers].find((i) => i.cle === id); if (!x) return;
  if (x.source === 'sante') return rdv(id.slice(4));
  const { moments } = A.habitudes(), f = x.fiche, g = x.google, ou = g?.le ? '' : A.ouCa(x.de, x.a, moments);
  feuille({
    titre: h(x.nom), sous: `${h(pour(x.qui))}, ${g?.le ? 'toute la journée' : plage(x)}`, ou: f ? (f.le ? dateLongue(f.le) : maj(quels(f.jours))) : maj(dateLongue(k)),
    contenu: `${ou ? `<p class="info">${h(ou)}</p>` : ''}${x.lieu ? `<p class="encart"><b>Où</b><br>${h(x.lieu)}</p>` : ''}${x.mot ? `<p class="encart agd-mot">${h(x.mot)}</p>` : ''}
      ${g ? lien(A.googleJour(k), 'Ouvrir dans Google Agenda', 'plein') : `${lien(A.versGoogle(f, k), 'Mettre dans Google Agenda', 'plein')}<p class="petit">Google s’ouvre avec le créneau déjà rempli${f.le ? '' : ', répétition comprise'}. Touchez « Enregistrer ».</p>`}
      ${f ? `<div class="deux"><button class="bouton bouton--doux" data-mod>${icone('crayon')} Modifier</button>${f.le ? '<button class="bouton bouton--doux" data-suppr>Supprimer</button>' : '<button class="bouton bouton--doux" data-sauf>Pas ce jour-là</button>'}</div>` : ''}`,
    pret(z) {
      z.querySelector('[data-mod]')?.addEventListener('click', () => editer(f));
      z.querySelector('[data-suppr]')?.addEventListener('click', () => { store.supprimer(f.id); fermer(); dire('Créneau supprimé', () => store.restaurer(f)); });
      z.querySelector('[data-sauf]')?.addEventListener('click', () => { const le = id === f.id && x.de === 0 && f.a <= f.de ? decaleCle(k, -1) : k; store.poser(f.id, { ...f, par: undefined, sauf: [...(f.sauf || []), le] }); fermer(); dire(`Retiré ${k === jourActuel() ? 'aujourd’hui' : `le ${dateCourte(k)}`} seulement`, () => store.restaurer(f)); });
    },
  });
}
/** Toucher une de ses tranches : ce qui s'y passe d'habitude, et de quoi y poser un créneau. */
export function moment(i) {
  const { moments, jours } = A.habitudes(), m = moments[i]; if (!m) return;
  feuille({
    titre: h(m.nom), sous: jours ? 'À ses heures habituelles' : 'À une heure moyenne pour son âge', qui: 'selene',
    contenu: `<button class="ligne ligne--carte" data-de="${m.de % 1440}" data-a2="${Math.min(m.de + 60, m.dodo) % 1440}">${icone('vitd')}<span><b>Éveillée, ${A.heure(m.de)} – ${A.heure(m.dodo)}</b><small>Poser un créneau ici : l’autre parent garde ${h(sonNom())}</small></span>${icone('plus', 'ico--p')}</button>
      <button class="ligne ligne--carte" data-de="${(m.dodo + 10) % 1440}" data-a2="${m.fin % 1440}">${icone('dodo')}<span><b>Dodo, ${A.heure(m.dodo)} – ${A.heure(m.fin)}</b><small>Poser un créneau ici : ${A.long(m.fin - m.dodo)} devant vous</small></span>${icone('plus', 'ico--p')}</button>`,
    pret: (f) => f.querySelectorAll('[data-de]').forEach((b) => b.addEventListener('click', () => editer(null, { de: +b.dataset.de, a: +b.dataset.a2 }))),
  });
}

/* --- Proposer une semaine --------------------------------------------------------------------- */
export function proposer() {
  const qui = A.moi(), { moments, jours } = A.habitudes(), v = { qui, sport: 90, quand: 'tot', heures: 20, jours: [1, 2, 3, 4, 5], ...store.reglage(`agenda-voulu-${qui}`, {}) };
  feuille({
    titre: 'Ma semaine', sous: jours ? 'Calée sur ses dodos des derniers jours' : 'Calée sur les dodos de son âge', qui: 'florine',
    contenu: `<div class="champ"><span class="champ__nom">Sport, trajet compris</span>${puces('sport', [['0', 'Aucun'], ['60', '1 h'], ['75', '1 h 15'], ['90', '1 h 30'], ['120', '2 h']], String(v.sport))}</div>
      <div class="champ" data-si-sport><span class="champ__nom">À quel moment ?</span>${puces('quand', [['tot', 'Avant son réveil'], ['sieste', 'Pendant sa sieste'], ['soir', 'En fin de journée']], v.quand)}</div>
      <div class="champ"><span class="champ__nom">Travail par semaine</span>${puces('heures', [['0', 'Aucun'], ['10', '10 h'], ['15', '15 h'], ['20', '20 h'], ['25', '25 h'], ['30', '30 h'], ['35', '35 h']], String(v.heures))}</div>
      <div class="champ" data-si-travail><span class="champ__nom">Mes jours de travail</span>${joursHtml(v.jours)}</div>
      <div class="champ"><span class="champ__nom">Ce que ça donne</span><div class="lignes prop"></div></div><p class="petit prop-total" aria-live="polite"></p>
      <div class="feuille__pied"><button type="button" class="bouton bouton--plein" data-ok>Mettre dans l’agenda</button></div>`,
    pret(f) {
      const z = f.querySelector('.prop'), sans = new Set(), vus = new Set(); let l = [];
      const sport = choix(f, 'sport', () => calcul()), quand = choix(f, 'quand', () => calcul()), heures = choix(f, 'heures', () => calcul()), js = lireJours(f, () => calcul());
      const cleDe = (x) => `${x.quoi}-${x.nom || ''}-${x.de}`, total = () => l.filter((x) => x.quoi === 'travail' && !sans.has(cleDe(x))).reduce((n, x) => n + (x.a - x.de) * x.jours.length, 0);
      const dire2 = () => { const n = total(), but = v.heures * 60, e = l.filter((x) => x.quoi === 'travail' && !sans.has(cleDe(x))).reduce((m, x) => { const d = A.morceaux(moments).filter((y) => y.sorte === 'eveil').reduce((t, y) => t + Math.max(0, Math.min(x.a, y.a) - Math.max(x.de, y.de)), 0); return m + d; }, 0); f.querySelector('.prop-total').textContent = n ? `${A.long(n)} de travail par semaine${n < but - 60 ? ', ses journées n’en laissent pas plus sans mordre sur vos soirées' : ''}. ${e >= 10 ? `Dont ${A.long(e)} par jour où elle est éveillée : ${A.lAutre(qui)} prend le relais.` : 'Tout tient pendant ses dodos.'}` : ''; };
      const calcul = () => {
        Object.assign(v, { sport: +sport(), quand: quand(), heures: +heures(), jours: js.lire() });
        f.querySelector('[data-si-sport]').hidden = !v.sport; f.querySelector('[data-si-travail]').hidden = !v.heures;
        l = A.proposer(moments, v).map((x) => ({ ...x, deja: A.croise(x, qui) }));
        for (const x of l) if (x.deja?.meme && !vus.has(cleDe(x))) sans.add(cleDe(x)); // déjà dans votre agenda : on ne le met pas deux fois
        l.forEach((x) => vus.add(cleDe(x)));
        z.innerHTML = l.map((x) => `<label class="ligne"><input type="checkbox" data-c="${h(cleDe(x))}" ${sans.has(cleDe(x)) ? '' : 'checked'}><span><b>${h(x.nom || A.QUOI[x.quoi].nom)}, ${plage(x)}</b><small>${h(pour(x.qui))}, ${quels(x.jours)}. ${h(A.ouCa(x.de, x.a, moments))}${x.deja ? `<em>${x.deja.meme ? 'Déjà dans l’agenda' : `Croise « ${h(x.deja.nom)} », ${NOMS[A.jourSemaine(x.deja.k) - 1]}`}</em>` : ''}</small></span></label>`).join('') || '<p class="ligne">Choisissez du sport ou du travail.</p>';
        dire2();
      };
      z.addEventListener('change', (e) => { const c = e.target.dataset.c; if (e.target.checked) sans.delete(c); else sans.add(c); dire2(); });
      calcul();
      f.querySelector('[data-ok]').addEventListener('click', () => {
        const { qui: _, ...garde } = v; store.regler(`agenda-voulu-${qui}`, garde);
        const annuler = A.adopter(l.filter((x) => !sans.has(cleDe(x))).map(({ deja, ...x }) => x), qui); fermer(); dire('Votre semaine est dans l’agenda', annuler);
      });
    },
  });
}

/* --- Relier Google Agenda ------------------------------------------------------------------------ */
const ETATS = { aucun: 'Pas encore relié', attente: 'En attente du robot', refuse: 'Google refuse cette adresse : recopiez-la', format: 'Cette adresse ne mène pas à un agenda', ok: 'Relié' };
export async function relier() {
  const l = A.parents(), etats = {}; for (const q of l) etats[q] = await A.etatDe(q);
  const d = A.depot() || 'votre-compte/votre-depot', pret = l.some((q) => A.adresse(q)), attente = l.some((q) => etats[q] === 'attente');
  feuille({
    titre: 'Google Agenda', sous: 'Vos deux agendas, lus ici toutes les demi-heures', qui: 'ondine',
    contenu: `<div class="lignes">${l.map((q) => `<div class="ligne">${icone(etats[q] === 'ok' ? 'calendrier' : 'etoile')}<span><b>${h(q)}</b><small>${ETATS[etats[q]]}${etats[q] === 'ok' ? `, ${s(A.google().qui[q]?.length || 0, 'événement')} sur 6 semaines` : ''}</small></span>${A.adresse(q) ? `<button class="lien" data-oter="${h(q)}">Retirer</button>` : ''}</div>`).join('')}</div>
      <h3 class="ss-titre">1. L’adresse de l’agenda</h3>
      <ol class="liste liste--nb"><li>Sur un ordinateur, ouvrez <b>calendar.google.com</b>. L’app du téléphone ne montre pas cette adresse.</li><li>À gauche, passez sur l’agenda, touchez <b>⋮</b>, puis <b>Paramètres et partage</b>.</li><li>Tout en bas, copiez <b>Adresse secrète au format iCal</b>.</li></ol>
      ${puces('qui', l.map((x) => [x, `Agenda de ${x}`]), l.find((q) => !A.adresse(q)) || A.moi())}
      <input class="saisie" name="adresse" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://calendar.google.com/…/basic.ics" aria-label="Adresse secrète au format iCal"><p class="erreur" role="alert" hidden></p>
      <button type="button" class="bouton bouton--doux bouton--large" data-garder>Garder cette adresse</button>
      ${pret ? `<h3 class="ss-titre">2. Le robot, une seule fois</h3><p>Un petit robot gratuit, dans votre dépôt GitHub, va lire vos agendas. ${attente ? 'Il attend ce réglage.' : 'Il est en marche.'}</p>
      <ol class="liste liste--nb"><li>Copiez le réglage.</li><li>Ouvrez GitHub. Dans <b>Name</b>, écrivez <b>AGENDA</b>. Dans <b>Secret</b>, collez.</li><li>Touchez <b>Add secret</b>. Vos agendas arrivent dans l’heure.</li></ol>
      <button type="button" class="bouton bouton--plein bouton--large" data-copier>Copier le réglage</button>
      <a class="bouton bouton--contour bouton--large" href="https://github.com/${h(d)}/settings/secrets/actions/new" target="_blank" rel="noopener">Ouvrir GitHub</a>
      <p class="petit">Si vous changez une adresse plus tard, recommencez cette étape : GitHub remplace l’ancien réglage.</p>` : ''}
      <p class="petit">Cette adresse permet de lire l’agenda : ne l’envoyez à personne. Le robot chiffre tout avant de le déposer, et seuls vos deux téléphones ont la clé.</p>`,
    pret(f) {
      const qui = choix(f, 'qui'), c = f.querySelector('[name=adresse]'), err = f.querySelector('.erreur'), non = (t) => { err.textContent = t; err.hidden = false; };
      f.querySelector('[data-garder]').addEventListener('click', () => {
        const x = A.lireAdresse(c.value); if (!x) return non('Cette adresse doit finir par « .ics ». Copiez « Adresse secrète au format iCal ».');
        if (A.publique(x)) return non('C’est l’adresse publique. Copiez celle du dessous, « Adresse secrète ».');
        A.relier(qui(), x); dire('Adresse gardée, chiffrée'); relier();
      });
      f.querySelectorAll('[data-oter]').forEach((b) => b.addEventListener('click', () => { const q = b.dataset.oter, x = A.adresse(q); A.relier(q, ''); dire(`Agenda de ${h(q)} retiré`, () => A.relier(q, x)); relier(); }));
      f.querySelector('[data-copier]')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(A.pourLeRobot()); dire('Réglage copié'); } catch { non('La copie a échoué. Réessayez.'); } });
    },
  });
  A.rafraichir(true);
}

