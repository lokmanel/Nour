/* L'accueil : ce qui se passe maintenant, puis sa journée, tranche par tranche. Rien de prévu ici : seulement ce qui s'est passé. */
import * as store from '../store.js';
import * as sync from '../sync.js';
import { icone } from '../icones.js';
import { h, s, nb, sonNom, ageActuel, profil, suivi, bilan, jourActuel, TYPES } from '../commun.js';
import { hm, duree, MIN, HEURE, dateLongue, decaleCle, deCle } from '../age.js';
import { journeeEnTranches, court } from '../tranches.js';
import { rituelDuMoment, avancement } from './rituels.js';
import { peutInstaller } from './bienvenue.js';
import { agendaDuJour } from './agenda.js';
import { proposerAvis } from './avis.js';
import { ligneHtml, nomCouche, nomRepas } from './tranche.js';

const depuis = (ms) => (ms < MIN ? 'un instant' : duree(ms));

/* --- En ce moment : la tranche en cours, maillon par maillon ------------------ */
const maille = ({ k, nom, val, sous, fait, vif, geste }) => {
  const c = `<span class="maille__o">${icone(k)}${fait ? `<i>${icone('ok')}</i>` : ''}</span><b>${nom}</b><span class="maille__v">${val}</span><small>${sous || ''}</small>`;
  const cl = `maille maille--${{ bib: 'rose', repas: 'soleil', vitd: 'soleil', couche: 'lagon', dodo: 'violet' }[k]}${fait ? ' est-fait' : ''}${vif ? ' est-vif' : ''}`;
  return `<li>${geste ? `<button class="${cl}" data-a="${geste}">${c}</button>` : `<div class="${cl}">${c}</div>`}</li>`;
};

function maintenant(j, c, su) {
  const t = Date.now(), r = c?.reel, p = c ? c.prevu : j.suivante?.prevu, d = su.dernier;
  let quoi = 'en ce moment', grand, sous = '', bouton;
  const repas = p?.quoi === 'repas' ? 'repas' : 'bib', motRepas = repas === 'bib' ? 'biberon' : 'repas';
  if (su.dort) {
    quoi = 'elle dort depuis'; grand = depuis(t - su.dort.t);
    bouton = `<button class="bouton bouton--lune bouton--large" data-a="reveil">${icone('vitd')} Elle est réveillée</button><button class="lien" data-a="noter:dodo">Réveillée plus tôt ? Mettre l’heure</button>`;
  } else if (r && !r.attente) {
    quoi = 'éveillée depuis'; grand = depuis(t - r.depuis);
    bouton = `<button class="bouton bouton--lune bouton--large" data-a="dort">${icone('dodo')} Elle s’endort</button><button class="lien" data-a="noter:dodo">Elle dort déjà ? Mettre l’heure du début</button>`;
  } else {
    if (r) { quoi = 'réveillée depuis'; grand = depuis(t - r.debut); } else grand = d ? 'Bonjour, petite fée' : 'On commence ?';
    if (!r) sous = d ? 'Notez son premier repas, sa journée se remplit toute seule.' : 'Notez son prochain biberon : sa journée se remplit toute seule.';
    bouton = `<button class="bouton bouton--plein bouton--large" data-a="noter:${repas}">${icone(repas)} Noter le ${motRepas}</button>`;
  }
  if (su.encore) bouton += `<button class="bouton bouton--contour bouton--large" data-a="encore">${icone('dodo')}<span>Elle dort encore<small>Reprendre le chrono de ${hm(su.fini.t)}</small></span></button>`;
  const nourrie = !!r?.repas.length, dodos = r?.dodos || [];
  const mailles = [
    maille({ k: nourrie && !r.ml ? 'repas' : repas, nom: motRepas === 'repas' ? 'Repas' : 'Biberon', fait: nourrie, val: nourrie ? nomRepas(r) : 'à noter', sous: nourrie ? hm(r.repas[0].t) : '', geste: nourrie && r.repas.length === 1 ? `corriger:${h(r.repas[0].id)}` : `noter:${repas}` }),
    maille({ k: 'vitd', nom: 'Éveil', fait: !!dodos.length, vif: !su.dort && !!r?.eveilEnCours, val: r?.eveilEnCours ? court(Math.max(0, t - r.depuis) / MIN) : r?.eveil !== undefined ? court(r.eveil / MIN) : '…', geste: r ? 'eveil' : '' }),
    maille({ k: 'couche', nom: 'Couche', fait: !!r?.couches.length, val: r?.couches.length ? nomCouche(r.couches) : 'à noter', sous: r?.couches.length ? hm(r.couches[r.couches.length - 1].t) : '', geste: 'noter:couche' }),
    maille({ k: 'dodo', nom: 'Dodo', fait: dodos.length && !r.dort, vif: !!su.dort, val: su.dort ? court((r?.dodo ?? t - su.dort.t) / MIN) : dodos.length ? court(r.dodo / MIN) : 'à noter', sous: dodos.length ? hm(dodos[0].de) : '', geste: 'noter:dodo' }), // pendant un dodo, ouvre « Elle dort » : un simple toucher n'arrête rien
  ];
  return `<section class="carte carte--mnt" aria-label="En ce moment">
    <div class="mnt__bloc"><p class="mnt__quoi">${c ? `${h(c.nom)}, ${quoi}` : quoi[0].toUpperCase() + quoi.slice(1)}</p><p class="mnt__grand">${grand}</p>${sous ? `<p class="mnt__sous">${sous}</p>` : ''}</div>
    <ol class="chaine">${mailles.join('')}</ol>
    <div class="mnt__pied">${bouton}${d ? `<p class="mnt__info">Dernier biberon <b>il y a ${depuis(t - d.t)}</b>, ${d.ml} ml${d.par ? ` par ${h(d.par)}` : ''}</p>` : ''}</div></section>`;
}
/** Tôt le matin, la tranche en cours peut encore appartenir à la nuit d'hier. */
export function trancheVive(j) {
  if (j.cours) return j.cours;
  const l = journeeEnTranches(decaleCle(j.k, -1)).lignes.filter((x) => x.reel).pop();
  return l?.reel.derniere && Date.now() - l.reel.ref < 14 * HEURE ? l : null;
}

/* --- Sa journée, tranche par tranche ---------------------------------------------------- */
const total = (k, ton, grand, sous) => `<div class="total total--${ton}">${icone(k)}<dd>${grand}</dd><dt>${sous}</dt></div>`;
function saJournee(j) {
  const b = bilan(j.k), auj = jourActuel();
  const nom = j.auj ? 'Sa journée' : j.k === decaleCle(auj, -1) ? 'Hier' : deCle(j.k).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<section class="bloc bloc--jour"><div class="jour"><button class="rond" data-a="jour:${decaleCle(j.k, -1)}" aria-label="Jour précédent" ${j.k <= profil().naissance ? 'disabled' : ''}>${icone('gauche')}</button>
      <div><h2>${nom[0].toUpperCase() + nom.slice(1)}</h2><p>${dateLongue(j.k)}</p></div>
      <button class="rond" data-a="jour:${decaleCle(j.k, 1)}" aria-label="Jour suivant" ${j.auj ? 'disabled' : ''}>${icone('chevron')}</button></div>
    ${j.auj ? '' : '<button class="lien" data-a="aller:accueil">Revenir à aujourd’hui</button>'}
    <dl class="totaux">${total('bib', 'rose', `${nb(b.ml)} ml`, b.bibs.length ? s(b.bibs.length, 'biberon') : 'de lait')}${total('dodo', 'violet', b.dodo ? duree(b.dodo) : '0 h', b.dodos.length ? `en ${s(b.dodos.length, 'dodo')}` : 'de dodo')}${total('couche', 'lagon', b.couches, `${b.couches > 1 ? 'couches' : 'couche'}${b.selles ? `, ${s(b.selles, 'selle')}` : ''}`)}</dl>
    <div class="tranches">
      <ol>${j.lignes.map((l) => ligneHtml(l)).join('')}</ol></div>
    <button class="bouton bouton--contour bouton--large" data-a="nouvelle">${icone('baguette')} Nouvelle tranche</button>
    <button class="lien" data-a="adapter">${icone('crayon')} Modifier les moments de la journée</button></section>`;
}

const installation = () => (peutInstaller() ? `<button class="ligne ligne--carte ligne--lien" data-a="installer">${icone('etoile')}<span><b>Installer l’app</b><small>Son icône sur l’écran d’accueil, en un geste</small></span>${icone('chevron', 'ico--p')}</button>` : '');
const invitation = () => (sync.accompagne() ? '' : `<button class="ligne ligne--carte ligne--lien" data-a="inviter">${icone('partage')}<span><b>Inviter l’autre parent</b><small>Un QR code à scanner ou un lien, sans compte</small></span>${icone('chevron', 'ico--p')}</button>`);

/** Ce que l'autre parent a noté depuis la dernière visite. */
function nouveautes(ui) {
  if (!ui.neuf?.length) return '';
  const parType = {};
  ui.neuf.forEach((e) => (parType[e.k] ||= []).push(e));
  const qui = [...new Set(ui.neuf.map((e) => e.par))].filter(Boolean).join(' et ');
  const l = [];
  if (parType.bib) l.push(`${s(parType.bib.length, 'biberon')} (${nb(parType.bib.reduce((n, e) => n + e.ml, 0))} ml)`);
  if (parType.dodo) l.push(s(parType.dodo.length, 'dodo'));
  if (parType.couche) l.push(s(parType.couche.length, 'couche'));
  Object.keys(parType).filter((k) => !['bib', 'dodo', 'couche'].includes(k)).forEach((k) => l.push(TYPES[k]?.nom.toLowerCase()));
  const mots = ui.neuf.filter((e) => e.mot);
  return `<section class="carte carte--neuf"><button class="rond rond--petit" data-a="vu" aria-label="J’ai vu">${icone('ok')}</button>
    <h2>Pendant votre absence</h2><p>${h(qui)} a noté ${l.join(', ').replace(/, ([^,]*)$/, ' et $1')}.</p>${mots.map((e) => `<p class="bulle">« ${h(e.mot)} »</p>`).join('')}</section>`;
}

function rituel() {
  const quoi = rituelDuMoment(), a = avancement(quoi);
  return `<button class="ligne ligne--carte" data-a="aller:rituels:${quoi}">${icone(quoi === 'matin' ? 'vitd' : 'dodo')}<span><b>Rituel ${{ matin: 'du matin', soir: 'du soir' }[quoi]}</b><small>${a.fait === a.total ? 'Accompli, bravo' : `${a.fait} sur ${a.total}`}</small></span><span class="points" aria-hidden="true">${Array.from({ length: a.total }, (_, i) => `<i class="${i < a.fait ? 'on' : ''}"></i>`).join('')}</span></button>`;
}

export function accueil(ui) {
  const j = journeeEnTranches(ui.jour || jourActuel());
  if (!j.auj) return saJournee(j);
  return `${maintenant(j, trancheVive(j), suivi())}
    ${nouveautes(ui)}
    ${agendaDuJour()}
    ${installation()}${invitation()}${proposerAvis()}
    ${saJournee(j)}
    ${rituel()}`;
}

/** Texte à envoyer au pédiatre. */
export function resumeMedecin() {
  const auj = jourActuel(), jours = Array.from({ length: 7 }, (_, i) => bilan(decaleCle(auj, -i - 1))).filter((b) => b.liste.length);
  const n = jours.length || 1, moy = (f) => jours.reduce((x, b) => x + f(b), 0) / n;
  const p = store.evenements('poids').slice(-3), t = store.evenements('temp').filter((e) => Date.now() - e.t < 7 * 24 * HEURE);
  return [`${sonNom()}, ${ageActuel().texte}`, `Sur ${s(jours.length, 'jour')} notés :`, `- lait : ${nb(Math.round(moy((b) => b.ml)))} ml par jour, ${nb(Math.round(moy((b) => b.bibs.length) * 10) / 10)} biberons`, `- sommeil : ${duree(moy((b) => b.dodo))} par jour`, `- couches : ${nb(Math.round(moy((b) => b.couches) * 10) / 10)} par jour, dont ${nb(Math.round(moy((b) => b.selles) * 10) / 10)} avec selles`, ...p.map((e) => `- ${new Date(e.t).toLocaleDateString('fr-FR')} : ${TYPES.poids.dire(e)}`), ...t.map((e) => `- température ${TYPES.temp.dire(e)}, le ${new Date(e.t).toLocaleDateString('fr-FR')} à ${hm(e.t)}`)].join('\n');
}
