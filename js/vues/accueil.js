/* L'accueil : où en est-on, et les gros boutons. */
import * as store from '../store.js';
import * as sync from '../sync.js';
import { icone } from '../icones.js';
import { h, s, nb, sonNom, ageActuel, profil, etape, suivi, bilan, jourActuel, reperesLait, TYPES } from '../commun.js';
import { hm, duree, MIN, HEURE, joursEntre, cle, ajoutMois, dateLongue, decaleCle } from '../age.js';
import { RDV, CONSEILS, ETAPES } from '../contenu.js';
import { rituelDuMoment, avancement } from './rituels.js';

const depuis = (ms, tot) => (ms < MIN ? tot : duree(ms));
const entre = (v, a, b) => Math.max(a, Math.min(b, v));

function maintenant(su) {
  const t = Date.now();
  let haut;
  if (!su.dernier) haut = `<div class="mnt__bloc"><p class="mnt__quoi">Dernier biberon</p><p class="mnt__grand">Rien de noté</p><p class="mnt__info">Notez le premier et je calcule la suite.</p></div>`;
  else {
    const d = su.dernier, p = su.prochain, milieu = (p.de + p.a) / 2;
    const bout = p.a + 20 * MIN, pos = (x) => entre(((x - d.t) / (bout - d.t)) * 100, 0, 100);
    const etat = t > p.a ? 'Elle a peut-être faim' : t >= p.de ? 'C’est à peu près l’heure' : `Prochain vers ${p.source === 'vous' ? `<b>${hm(milieu)}</b>` : `<b>${hm(p.de)}</b> – <b>${hm(p.a)}</b>`}`;
    haut = `<div class="mnt__bloc"><p class="mnt__quoi">Dernier biberon</p><p class="mnt__grand">${depuis(t - d.t, '') ? `il y a ${duree(t - d.t)}` : 'à l’instant'}</p>
      <p class="mnt__info">${d.ml} ml à ${hm(d.t)}${d.par ? `, par ${h(d.par)}` : ''}</p></div>
      <div class="route" role="img" aria-label="Prochain biberon estimé entre ${hm(p.de)} et ${hm(p.a)}">
        <span class="route__zone" style="left:${pos(p.de)}%;right:${100 - pos(p.a)}%"></span><span class="route__fait" style="width:${pos(t)}%"></span><span class="route__astre" style="left:${pos(t)}%">${icone('etoile')}</span></div>
      <p class="mnt__suite">${etat}<small>${p.source === 'vous' ? 'd’après vos derniers biberons' : 'repère pour son âge'}</small></p>`;
  }
  const [mini, maxi] = etape().eveil;
  let bas;
  if (su.dort) bas = `<div><p class="mnt__quoi">Elle dort depuis</p><p class="mnt__dodo">${depuis(t - su.dort.t, 'un instant')}</p><p class="mnt__info">Endormie à ${hm(su.dort.t)}${su.dort.par ? `, par ${h(su.dort.par)}` : ''}</p></div><button class="bouton bouton--lune" data-a="reveil">Réveillée</button>`;
  else if (su.eveil) {
    const m = (t - su.eveil) / MIN;
    const mot = m < mini ? `En forme pour l’instant` : m <= maxi ? 'Guettez les bâillements' : 'Elle est sûrement fatiguée';
    bas = `<div><p class="mnt__quoi">Éveillée depuis</p><p class="mnt__dodo">${depuis(t - su.eveil, 'un instant')}</p><p class="mnt__info">${mot}</p><span class="jauge jauge--${m < mini ? 'ok' : m <= maxi ? 'mi' : 'fin'}"><i style="width:${entre((m / maxi) * 100, 4, 100)}%"></i></span></div><button class="bouton bouton--lune" data-a="dort">Elle s’endort</button>`;
  } else bas = `<div><p class="mnt__dodo mnt__dodo--q">Elle dort ou pas ?</p><p class="mnt__info">Lancez le chrono au prochain dodo.</p></div><button class="bouton bouton--lune" data-a="dort">Elle s’endort</button>`;
  return `<section class="carte carte--mnt" aria-label="En ce moment">${haut}<div class="mnt__bas">${icone('dodo')}${bas}</div></section>`;
}

const gemme = (k, nom = TYPES[k].nom) => `<button class="gemme gemme--${TYPES[k]?.ton || 'soleil'}" data-a="noter:${k}">${icone(k)}<span>${nom}</span></button>`;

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

function aujourdhui(b) {
  const [mini, maxi] = reperesLait();
  return `<section class="bloc"><div class="bloc__tete"><h2>Aujourd’hui</h2><button class="lien" data-a="aller:carnet">Tout le carnet</button></div>
    <div class="tuiles">
      <div class="tuile tuile--large"><p class="tuile__v">${nb(b.ml)}<small> ml</small></p><p class="tuile__n">${s(b.bibs.length, 'biberon')}</p>
        <span class="mesure" role="img" aria-label="Repère : ${mini} à ${maxi} ml par jour"><i class="mesure__zone" style="left:${(mini / (maxi * 1.15)) * 100}%;right:${100 - (1 / 1.15) * 100}%"></i><i class="mesure__v" style="width:${entre((b.ml / (maxi * 1.15)) * 100, 0, 100)}%"></i></span>
        <p class="tuile__r">repère ${mini} à ${maxi} ml par jour</p></div>
      <div class="tuile"><p class="tuile__v">${duree(b.dodo).replace(' min', '<small> min</small>')}</p><p class="tuile__n">de sommeil</p></div>
      <div class="tuile"><p class="tuile__v">${b.couches}</p><p class="tuile__n">${b.couches > 1 ? 'couches' : 'couche'}${b.selles ? `, dont ${b.selles} avec selles` : ''}</p></div>
    </div></section>`;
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
  const su = suivi(), b = bilan(jourActuel());
  const m = ageActuel().mois;
  const recents = b.liste.slice(-5).reverse();
  return `${maintenant(su)}
    <div class="gemmes">${m < 4 ? gemme('bib') + gemme('dodo') + gemme('couche') : gemme('bib') + gemme('repas') + gemme('dodo') + gemme('couche')}</div>
    ${nouveautes(ui)}
    ${sync.estConnecte() ? '' : `<button class="ligne ligne--carte ligne--lien" data-a="relier">${icone('partage')}<span><b>Relier vos deux téléphones</b><small>Tout ce que l’un note apparaît chez l’autre</small></span>${icone('chevron', 'ico--p')}</button>`}
    ${rituel()}
    ${aujourdhui(b)}
    ${recents.length ? `<section class="bloc"><h2>Derniers gestes</h2><ol class="fil">${recents.map(evenementHtml).join('')}</ol></section>` : ''}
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
