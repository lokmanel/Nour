/* L'accueil : ce qui se passe maintenant, puis sa journée, tranche par tranche, prévu contre réel. */
import * as store from '../store.js';
import * as sync from '../sync.js';
import { icone } from '../icones.js';
import { h, s, nb, sonNom, ageActuel, profil, etape, suivi, bilan, jourActuel, reperesLait, TYPES } from '../commun.js';
import { hm, duree, MIN, HEURE, joursEntre, cle, ajoutMois, dateLongue, decaleCle, deCle } from '../age.js';
import { RDV, CONSEILS, ETAPES } from '../contenu.js';
import { journeeEnTranches, planPerso, etapeDuJour, court, plage, entreHeures } from '../tranches.js';
import { rituelDuMoment, avancement } from './rituels.js';
import { peutInstaller } from './bienvenue.js';

const entre = (v, a, b) => Math.max(a, Math.min(b, v));
const depuis = (ms) => (ms < MIN ? 'un instant' : duree(ms));
const milieu = ([a, b]) => ((a + b) / 2) * MIN;

/* --- En ce moment : la tranche en cours, maillon par maillon ------------------ */
const nomCouche = (l) => (l.length > 1 ? `${l.length} couches` : l[0].pipi && l[0].selles ? 'pipi, selles' : l[0].selles ? 'selles' : 'pipi');
const nomRepas = (r) => (r.ml ? `${r.ml} ml` : r.repas[0]?.quoi?.slice(0, 14) || 'mangé');

/** Barre d'avancement : la zone rayée est ce qui est prévu, l'étoile est maintenant. */
function route(t, depart, zone, dire) {
  const bout = Math.max(zone[1] + (zone[1] - depart) * 0.18, depart + 1), pos = (x) => entre(((x - depart) / (bout - depart)) * 100, 0, 100);
  return `<div class="route" role="img" aria-label="${dire}"><span class="route__zone" style="left:${pos(zone[0])}%;right:${100 - pos(zone[1])}%"></span><span class="route__fait" style="width:${pos(t)}%"></span><span class="route__astre" style="left:${pos(t)}%">${icone('etoile')}</span></div>`;
}
const maille = ({ k, nom, val, sous, fait, vif, geste }) => {
  const c = `<span class="maille__o">${icone(k)}${fait ? `<i>${icone('ok')}</i>` : ''}</span><b>${nom}</b><span class="maille__v">${val}</span><small>${sous || ''}</small>`;
  const cl = `maille maille--${{ bib: 'rose', repas: 'soleil', vitd: 'soleil', couche: 'lagon', dodo: 'violet' }[k]}${fait ? ' est-fait' : ''}${vif ? ' est-vif' : ''}`;
  return `<li>${geste ? `<button class="${cl}" data-a="${geste}">${c}</button>` : `<div class="${cl}">${c}</div>`}</li>`;
};

function maintenant(j, c, su) {
  const t = Date.now(), r = c?.reel, p = c?.prevu || j.suivante?.prevu, d = su.dernier, q = su.prochain;
  let quoi = 'en ce moment', grand, sous = '', barre = '', bouton;
  const repas = p?.quoi === 'repas' ? 'repas' : 'bib', motRepas = repas === 'bib' ? 'biberon' : 'repas';
  if (su.dort) {
    const de = r?.dodos.length ? r.dodos[r.dodos.length - 1].de : su.dort.t, z = p?.dodo && r && [de + p.dodo[0] * MIN, de + p.dodo[1] * MIN];
    quoi = 'elle dort depuis'; grand = depuis(t - su.dort.t);
    if (z) { sous = t > z[1] ? 'Plus long que prévu, profitez-en' : `Réveil prévu entre ${entreHeures(...z, ' et ')}`; barre = route(t, de, z, sous); }
    bouton = `<button class="bouton bouton--lune bouton--large" data-a="reveil">${icone('vitd')} Elle est réveillée</button>`;
  } else if (r && !r.attente) {
    const z = p?.eveil && [r.debut + p.eveil[0] * MIN, r.debut + p.eveil[1] * MIN];
    quoi = 'éveillée depuis'; grand = depuis(t - r.debut);
    if (z) { sous = t < z[0] ? `Dodo prévu entre ${entreHeures(...z, ' et ')}` : t <= z[1] ? 'Guettez les bâillements, c’est bientôt l’heure' : 'Plus longtemps que prévu, elle est peut-être fatiguée'; barre = route(t, r.debut, z, sous); } else sous = 'Pas de dodo prévu dans cette tranche';
    bouton = `<button class="bouton bouton--lune bouton--large" data-a="dort">${icone('dodo')} Elle s’endort</button>`;
  } else {
    if (r) { quoi = 'réveillée depuis'; grand = depuis(t - r.debut); } else grand = d ? 'Bonjour, petite fée' : 'On commence ?';
    if (q && d && t - d.t < 14 * HEURE) { sous = t > q.a ? `Elle a peut-être faim, le ${motRepas} était attendu vers ${entreHeures((q.de + q.a) / 2, (q.de + q.a) / 2)}` : t >= q.de ? `C’est à peu près l’heure du ${motRepas}` : `Prochain ${motRepas} vers ${entreHeures((q.de + q.a) / 2, (q.de + q.a) / 2)}`; barre = route(t, d.t, [q.de, q.a], sous); }
    else sous = d ? 'Notez son premier repas, sa journée se remplit toute seule.' : 'Notez son prochain biberon : sa journée se remplit toute seule.';
    bouton = `<button class="bouton bouton--plein bouton--large" data-a="noter:${repas}">${icone(repas)} Noter le ${motRepas}</button>`;
  }
  const nourrie = !!r?.repas.length, dodos = r?.dodos || [];
  const mailles = [
    maille({ k: nourrie && !r.ml ? 'repas' : repas, nom: motRepas === 'repas' ? 'Repas' : 'Biberon', fait: nourrie, val: nourrie ? nomRepas(r) : 'à venir', sous: nourrie ? hm(r.repas[0].t) : p ? hm(p.milieu) : '', geste: nourrie && r.repas.length === 1 ? `corriger:${h(r.repas[0].id)}` : `noter:${repas}` }),
    maille({ k: 'vitd', nom: 'Éveil', fait: !!dodos.length, vif: !su.dort && !!r?.eveilEnCours, val: r?.eveil !== undefined ? court(r.eveil / MIN) : '…', sous: p?.eveil ? plage(p.eveil) : '' }),
    maille({ k: 'couche', nom: 'Couche', fait: !!r?.couches.length, val: r?.couches.length ? nomCouche(r.couches) : 'à noter', sous: r?.couches.length ? hm(r.couches[r.couches.length - 1].t) : 'prévu 1', geste: 'noter:couche' }),
    maille({ k: 'dodo', nom: 'Dodo', fait: dodos.length && !r.dort, vif: !!su.dort, val: su.dort ? court((r?.dodo ?? t - su.dort.t) / MIN) : dodos.length ? court(r.dodo / MIN) : 'à venir', sous: p?.dodo ? plage(p.dodo) : 'pas prévu', geste: su.dort ? 'reveil' : 'noter:dodo' }),
  ];
  return `<section class="carte carte--mnt" aria-label="En ce moment">
    <div class="mnt__bloc"><p class="mnt__quoi">${c ? `${c.nom === 'En plus' ? 'Tranche en plus' : h(c.nom)}, ${quoi}` : quoi[0].toUpperCase() + quoi.slice(1)}</p><p class="mnt__grand">${grand}</p>${sous ? `<p class="mnt__sous">${sous}</p>` : ''}</div>${barre}
    <ol class="chaine">${mailles.join('')}</ol>
    <div class="mnt__pied">${bouton}${d ? `<p class="mnt__info">Dernier biberon <b>il y a ${depuis(t - d.t)}</b>, ${d.ml} ml${d.par ? ` par ${h(d.par)}` : ''}${su.dort || (r && !r.attente) ? `. Prochain vers <b>${entreHeures((q.de + q.a) / 2, (q.de + q.a) / 2)}</b>` : ''}</p>` : ''}</div></section>`;
}
/** Tôt le matin, la tranche en cours peut encore appartenir à la nuit d'hier. */
function trancheVive(j) {
  if (j.cours) return j.cours;
  const l = journeeEnTranches(decaleCle(j.k, -1)).lignes.filter((x) => x.reel).pop();
  return l?.reel.derniere && Date.now() - l.reel.ref < 14 * HEURE ? l : null;
}

/* --- Sa journée : prévu et réel ---------------------------------------------------- */
function ruban(j, b) {
  const pc = (t) => entre(((t - j.a) / (j.b - j.a)) * 100, 0, 100), bout = (de, vers, cl) => (vers > j.a && de < j.b ? `<i class="${cl}" style="left:${pc(de)}%;width:${pc(vers) - pc(de)}%"></i>` : '');
  const { debut } = profil(), t = Date.now(), la = t > j.a && t < j.b ? `<i class="rb__la" style="left:${pc(t)}%"></i>` : '';
  const prevu = j.plan.map((p) => { const de = p.dodo && p.milieu + milieu(p.eveil || [0, 0]); return (de ? bout(de, de + milieu(p.dodo), 'rb__dodo') : '') + `<i class="rb__bib" style="left:${pc(p.milieu)}%"></i>`; }).join('');
  const reel = b.dodos.map((d) => bout(d.de, d.vers, 'rb__dodo')).join('') + b.liste.filter((e) => e.k === 'bib' || e.k === 'repas').map((e) => `<i class="rb__bib" style="left:${pc(e.t)}%"></i>`).join('');
  return `<div class="rb" role="img" aria-label="Prévu : ${s(j.plan.length, 'repas', 'repas')}. Réel : ${s(b.bibs.length, 'biberon')} et ${duree(b.dodo)} de sommeil.">
      <span>Prévu</span><div class="rb__p rb__p--prevu">${prevu}${la}</div><span>Réel</span><div class="rb__p">${reel}${la}</div>
      <span></span><div class="rb__h">${[0, 6, 12, 18, 24].map((x) => `<em style="left:${(x / 24) * 100}%">${(debut + x) % 24} h</em>`).join('')}</div></div>
    <p class="legende"><span><i class="cle cle--rose"></i>Repas</span><span><i class="cle cle--violet"></i>Dodo</span></p>`;
}
const signe = (v, dire) => `${v > 0 ? '+' : '−'}${dire(Math.abs(v))}`;
const ec = (v, dire) => (v === undefined ? '' : v === 0 ? `<small class="ec ec--ok">${icone('ok')}<span class="sr">comme prévu</span></small>` : `<small class="ec">${signe(v, dire)}</small>`);
const enMin = (ms) => court(ms / MIN);

function ligne(l, i, j, ui) {
  const { reel: r, prevu: p, etat } = l, t = Date.now(), ouvert = ui.tranche === l.id, passe = etat !== 'avenir';
  const suivante = j.lignes.slice(i + 1).find((x) => x.reel)?.reel;
  // Heures proposées pour compléter une case vide d'une tranche passée.
  const base = Math.min(r?.repas[0]?.t ?? r?.debut ?? p.milieu, t - 5 * MIN), deDodo = (r?.debut ?? base) + milieu(p?.eveil || [45, 75]);
  const finDodo = Math.min(suivante ? suivante.debut : Infinity, deDodo + milieu(p?.dodo || [45, 75]), t);
  const plus = { [p?.quoi || 'bib']: `${Math.min(p?.milieu ?? base, suivante ? suivante.debut - 30 * MIN : Infinity, t - 5 * MIN)}`, couche: `${Math.min(base + 15 * MIN, t)}`, dodo: `${Math.min(deDodo, finDodo - 20 * MIN)}:${finDodo}` };
  const cas = (k, liste, val, e, ton) => {
    if (liste.length) return `<button class="cs cs--${ton}" data-a="${liste.length === 1 ? `corriger:${h(liste[0].id)}` : `tranche:${l.id}`}"><b>${val}</b>${e}</button>`;
    return `<button class="cs cs--vide" data-a="${etat === 'cours' ? `noter:${k}` : `ajouter:${k}:${plus[k]}`}" aria-label="Noter : ${TYPES[k].nom.toLowerCase()}, ${h(l.nom)}">${icone('plus')}</button>`;
  };
  const eveil = r?.eveil ?? (p?.dodo ? undefined : r?.eveilSansDodo); // dodo prévu mais pas noté : on ne devine pas son éveil
  const evs = r ? [...r.repas, ...r.couches, ...r.autres, ...r.dodos.map((d) => d.e)].sort((a, b) => a.t - b.t) : [];
  const heure = r?.repas[0] ? hm(r.repas[0].t) : etat === 'cours' ? 'en attente' : '';
  const dit = l.ecarts.heure === undefined ? '' : l.ecarts.heure === 0 ? '<em class="tr__e tr__e--ok">à l’heure</em>' : `<em class="tr__e">${enMin(Math.abs(l.ecarts.heure))} plus ${l.ecarts.heure > 0 ? 'tard' : 'tôt'}</em>`;
  return `<li class="tr tr--${etat}"${etat === 'cours' ? ' aria-current="true"' : ''}>
    <button class="tr__tete" data-a="tranche:${l.id}" aria-expanded="${ouvert}"><span><b>${h(l.nom)}</b><small>${p ? `prévu ${entreHeures(p.de, p.a)}` : 'pas dans la journée type'}</small></span><span class="tr__h">${heure ? `<b>${heure}</b>` : ''}${dit}${etat === 'vide' ? '<em class="tr__e">rien de noté</em>' : ''}</span>${icone('chevron', 'ico--p')}</button>
    <div class="tr__g">${p ? `<span class="tr__l">Prévu</span><span class="pv">${p.quoi === 'repas' ? 'repas' : p.ml.length ? `${[...new Set(p.ml)].join('–')} ml` : 'biberon'}</span><span class="pv">${p.eveil ? plage(p.eveil) : 'éveillée'}</span><span class="pv">1</span><span class="pv">${p.dodo ? plage(p.dodo) : 'aucun'}</span>` : ''}
      ${passe ? `<span class="tr__l">Réel</span>${cas(p?.quoi || 'bib', r?.repas || [], r ? nomRepas(r) : '', ec(l.ecarts.repas, (v) => `${v} ml`), 'rose')}
      <span class="cs cs--soleil${eveil === undefined ? ' cs--rien' : ''}"><b>${eveil === undefined ? '–' : r.dodos[0]?.suite ? 'aucun' : enMin(eveil)}</b>${ec(l.ecarts.eveil, enMin)}</span>
      ${cas('couche', r?.couches || [], r?.couches.length ? nomCouche(r.couches) : '', ec(l.ecarts.couche), 'lagon')}
      ${r?.dort || r?.dodos.length || p?.dodo || !r?.eveilSansDodo ? cas('dodo', (r?.dodos || []).map((d) => d.e), r ? enMin(r.dodo) : '', r?.dort && !l.ecarts.dodo ? '<small class="ec ec--vif">en cours</small>' : ec(l.ecarts.dodo, enMin), 'violet') : '<span class="cs cs--rien"><b>aucun</b></span>'}` : ''}</div>
    ${r?.autres.length ? `<p class="tr__aussi">${r.autres.map((e) => `<button data-a="corriger:${h(e.id)}">${icone(e.k)}${e.k === 'note' ? `« ${h(e.mot?.slice(0, 60))} »` : `${TYPES[e.k]?.nom}${['temp', 'med', 'ventre', 'poids'].includes(e.k) ? ` ${h(TYPES[e.k].dire(e))}` : ''}`} <small>${hm(e.t)}</small></button>`).join('')}</p>` : ''}
    ${ouvert ? `<div class="tr__plus">${p?.mot ? `<p class="petit">${p.mot}</p>` : ''}${evs.length ? `<ol class="fil">${evs.map(evenementHtml).join('')}</ol>` : ''}</div>` : ''}</li>`;
}

function saJournee(j, ui) {
  const b = bilan(j.k), auj = jourActuel(), [mini, maxi] = reperesLait(), e = etapeDuJour(j.k);
  const nom = j.auj ? 'Sa journée' : j.k === decaleCle(auj, -1) ? 'Hier' : deCle(j.k).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<section class="bloc bloc--jour"><div class="jour"><button class="rond" data-a="jour:${decaleCle(j.k, -1)}" aria-label="Jour précédent" ${j.k <= profil().naissance ? 'disabled' : ''}>${icone('gauche')}</button>
      <div><h2>${nom[0].toUpperCase() + nom.slice(1)}</h2><p>${dateLongue(j.k)}</p></div>
      <button class="rond" data-a="jour:${decaleCle(j.k, 1)}" aria-label="Jour suivant" ${j.auj ? 'disabled' : ''}>${icone('chevron')}</button></div>
    ${j.auj ? '' : '<button class="lien" data-a="aller:accueil">Revenir à aujourd’hui</button>'}
    <div class="carte">${ruban(j, b)}
      <dl class="totaux"><div><dt>Lait</dt><dd>${nb(b.ml)} ml</dd><dd>repère ${mini}–${maxi}</dd></div><div><dt>Sommeil</dt><dd>${duree(b.dodo)}</dd><dd>repère ${e.sommeil}</dd></div><div><dt>Couches</dt><dd>${b.couches}</dd><dd>${b.selles ? `dont ${b.selles} selles` : 'une par tranche'}</dd></div></dl></div>
    <div class="tranches"><div class="tranches__t" aria-hidden="true"><span></span>${[['bib', 'Repas'], ['vitd', 'Éveil'], ['couche', 'Couche'], ['dodo', 'Dodo']].map(([k, x]) => `<span>${icone(k)}${x}</span>`).join('')}</div>
      <ol>${j.lignes.map((l, i) => ligne(l, i, j, ui)).join('')}</ol></div>
    <button class="lien" data-a="adapter">${icone('crayon')} ${planPerso(etape()) ? 'Modifier votre journée type' : 'Adapter la journée type'}</button></section>`;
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

export function prochainRdv() {
  const { naissance } = profil(), auj = cle(new Date());
  for (const r of RDV) {
    const f = store.lireFiche(`rdv-${r.id}`);
    if (f?.fait) continue;
    const le = f?.quand ? f.quand.slice(0, 10) : ajoutMois(naissance, r.mois);
    if (joursEntre(le, auj) > 45) continue;
    return { ...r, le, heure: f?.quand?.slice(11, 16), jours: joursEntre(auj, le) };
  }
  return null;
}
const dans = (j) => (j === 0 ? 'aujourd’hui' : j === 1 ? 'demain' : j < 0 ? `prévu il y a ${s(-j, 'jour')}` : `dans ${s(j, 'jour')}`);

function aVenir() {
  const { naissance } = profil(), a = ageActuel(), e = etape();
  const r = prochainRdv();
  const suiv = ETAPES[ETAPES.indexOf(e) + 1];
  const l = [];
  if (r && r.jours <= 30) l.push(`<button class="ligne" data-a="aller:grandir:sante">${icone('med')}<span><b>${r.titre} : examen${r.vaccins.length ? ' et vaccins' : ''}</b><small>${r.heure ? `${dateLongue(r.le)} à ${r.heure.replace(':', ' h ')}` : `${dans(r.jours)}, pensez au rendez-vous`}</small></span>${icone('chevron', 'ico--p')}</button>`);
  if (suiv) { const j = joursEntre(cle(new Date()), ajoutMois(naissance, suiv.de)); if (j > 0 && j <= 45) l.push(`<button class="ligne" data-a="aller:grandir:age">${icone('etoile')}<span><b>Prochaine transformation : ${suiv.nom}</b><small>${dans(j)}, à ${suiv.de} mois</small></span>${icone('chevron', 'ico--p')}</button>`); }
  return l.length ? `<section class="bloc"><h2>À venir</h2><div class="lignes">${l.join('')}</div></section>` : '';
}

function rituel() {
  const quoi = rituelDuMoment(), a = avancement(quoi);
  return `<button class="ligne ligne--carte" data-a="aller:rituels:${quoi}">${icone(quoi === 'matin' ? 'vitd' : 'dodo')}<span><b>Rituel ${{ matin: 'du matin', soir: 'du soir', nuit: 'de la nuit' }[quoi]}</b><small>${a.fait === a.total ? 'Accompli, bravo' : `${a.fait} sur ${a.total}`}</small></span><span class="points" aria-hidden="true">${Array.from({ length: a.total }, (_, i) => `<i class="${i < a.fait ? 'on' : ''}"></i>`).join('')}</span></button>`;
}

function conseil() {
  const m = ageActuel().mois, l = CONSEILS.filter(([a, b]) => m >= a && m < b);
  if (!l.length) return '';
  return `<section class="conseil"><p>${l[Math.floor(Date.now() / (12 * HEURE)) % l.length][2]}</p></section>`;
}

export function evenementHtml(e) {
  const T = TYPES[e.k]; if (!T) return '';
  const d = T.dire(e);
  return `<li><button class="ev ev--${T.ton}" data-a="corriger:${h(e.id)}"><time>${hm(e.t)}</time><span class="ev__ico">${icone(e.k)}</span><span class="ev__txt"><b>${T.nom}${d ? `<em> ${h(d)}</em>` : ''}</b>${e.mot ? `<small>« ${h(e.mot)} »</small>` : ''}</span>${e.par ? `<span class="ev__par" title="${h(e.par)}">${h(e.par.slice(0, 8))}</span>` : ''}</button></li>`;
}

export function accueil(ui) {
  const j = journeeEnTranches(ui.jour || jourActuel());
  if (!j.auj) return saJournee(j, ui);
  return `${maintenant(j, trancheVive(j), suivi())}
    ${nouveautes(ui)}
    ${installation()}${invitation()}
    ${saJournee(j, ui)}
    ${rituel()}
    ${aVenir()}
    ${conseil()}
    <button class="lien lien--alerte" data-a="urgence">${icone('alerte')} Quand appeler le médecin ou le 15 ?</button>`;
}

/** Texte à envoyer au pédiatre. */
export function resumeMedecin() {
  const auj = jourActuel(), jours = Array.from({ length: 7 }, (_, i) => bilan(decaleCle(auj, -i - 1))).filter((b) => b.liste.length);
  const n = jours.length || 1, moy = (f) => jours.reduce((x, b) => x + f(b), 0) / n;
  const p = store.evenements('poids').slice(-3), t = store.evenements('temp').filter((e) => Date.now() - e.t < 7 * 24 * HEURE);
  return [`${sonNom()}, ${ageActuel().texte}`, `Sur ${s(jours.length, 'jour')} notés :`, `- lait : ${nb(Math.round(moy((b) => b.ml)))} ml par jour, ${nb(Math.round(moy((b) => b.bibs.length) * 10) / 10)} biberons`, `- sommeil : ${duree(moy((b) => b.dodo))} par jour`, `- couches : ${nb(Math.round(moy((b) => b.couches) * 10) / 10)} par jour, dont ${nb(Math.round(moy((b) => b.selles) * 10) / 10)} avec selles`, ...p.map((e) => `- ${new Date(e.t).toLocaleDateString('fr-FR')} : ${TYPES.poids.dire(e)}`), ...t.map((e) => `- température ${TYPES.temp.dire(e)}, le ${new Date(e.t).toLocaleDateString('fr-FR')} à ${hm(e.t)}`)].join('\n');
}
