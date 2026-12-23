/* Le carnet : une journée en détail, puis la semaine. */
import { icone } from '../icones.js';
import { h, s, nb, bilan, derniersJours, jourActuel, observations, reperesLait, profil, TYPES } from '../commun.js';
import { HEURE, dateLongue, deCle, decaleCle, duree, hm } from '../age.js';
import { evenementHtml } from './accueil.js';

function ruban(b) {
  const pc = (t) => ((t - b.a) / (b.b - b.a)) * 100;
  const { debut } = profil();
  const reperes = [0, 6, 12, 18, 24].map((x) => `<span style="left:${(x / 24) * 100}%">${(debut + x) % 24} h</span>`).join('');
  const maintenant = Date.now();
  return `<div class="ruban24" role="img" aria-label="${s(b.bibs.length, 'biberon')} et ${duree(b.dodo)} de sommeil sur 24 heures">
      <div class="ruban24__piste">${b.dodos.map((d) => `<i class="ruban24__dodo" style="left:${pc(d.de)}%;width:${pc(d.vers) - pc(d.de)}%"></i>`).join('')}${b.bibs.map((e) => `<i class="ruban24__bib" style="left:${pc(e.t)}%"></i>`).join('')}${maintenant > b.a && maintenant < b.b ? `<i class="ruban24__la" style="left:${pc(maintenant)}%"></i>` : ''}</div>
      <div class="ruban24__h" aria-hidden="true">${reperes}</div></div>
    <p class="legende"><span><i class="cle cle--violet"></i>Dodo</span><span><i class="cle cle--rose"></i>Biberon</span></p>`;
}

/* Colonnes sur 7 jours : une seule série, repère en pointillés, valeur au toucher. */
function colonnes({ titre, jours, val, dire, ton, cle, choisi, repere, echelle, unite }) {
  const L = 326, H = 128, bas = 104, haut = 14, larg = L - 34;
  const max = Math.max(echelle, ...jours.map(val)) * 1.08;
  const y = (v) => bas - (v / max) * (bas - haut);
  const pas = larg / jours.length, w = 22;
  const sel = jours.findIndex((b) => b.k === choisi);
  const grad = [echelle / 2, echelle];
  return `<figure class="graph"><figcaption><b>${titre}</b><span>${sel >= 0 ? `${deCle(jours[sel].k).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })} : <strong>${dire(val(jours[sel]))}</strong>` : 'Touchez un jour'}</span></figcaption>
    <svg viewBox="0 0 ${L} ${H}" role="group" aria-label="${titre} sur 7 jours">
      ${grad.map((g) => `<path class="g-ligne" d="M0 ${y(g)}H${larg}"/><text class="g-axe" x="${larg + 5}" y="${y(g) + 4}">${unite(g)}</text>`).join('')}<path class="g-ligne g-ligne--base" d="M0 ${bas}H${larg}"/>
      ${jours.map((b, i) => { const v = val(b), x = i * pas + (pas - w) / 2, ht = bas - y(v), r = Math.min(4, ht); return `<g class="g-col g-col--${ton}${i === sel ? ' on' : ''}" role="button" tabindex="0" data-a="graph:${cle}:${b.k}" aria-label="${dateLongue(b.k)} : ${dire(v)}"><rect x="${i * pas}" y="0" width="${pas}" height="${H}" fill="transparent"/>${ht > 0.5 ? `<path d="M${x} ${bas}V${y(v) + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${bas}z"/>` : ''}<text class="g-jour" x="${x + w / 2}" y="${bas + 17}" text-anchor="middle">${deCle(b.k).toLocaleDateString('fr-FR', { weekday: 'narrow' })}</text></g>`; }).join('')}
      ${repere ? `<path class="g-repere" d="M0 ${y(repere)}H${larg}"/>` : ''}
    </svg>${repere ? `<p class="petit">Pointillés : ${dire(repere)}, le bas de votre repère.</p>` : ''}</figure>`;
}

export function carnet(ui) {
  const auj = jourActuel(), k = ui.jour || auj, b = bilan(k);
  const premier = profil().naissance;
  const sem = derniersJours(7, auj).map((j) => bilan(j));
  const obs = observations();
  const d = deCle(k);
  const nomJour = k === auj ? 'Aujourd’hui' : k === decaleCle(auj, -1) ? 'Hier' : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const jeu = sem.some((x) => x.liste.length);
  return `<div class="jour"><button class="rond" data-a="jour:${decaleCle(k, -1)}" aria-label="Jour précédent" ${k <= premier ? 'disabled' : ''}>${icone('gauche')}</button>
      <div><h2>${nomJour[0].toUpperCase() + nomJour.slice(1)}</h2><p>${dateLongue(k)}, de ${profil().debut} h à ${profil().debut} h</p></div>
      <button class="rond" data-a="jour:${decaleCle(k, 1)}" aria-label="Jour suivant" ${k >= auj ? 'disabled' : ''}>${icone('chevron')}</button></div>
    <section class="carte">${ruban(b)}
      <dl class="chiffres"><div><dt>Lait</dt><dd>${nb(b.ml)} ml</dd></div><div><dt>Biberons</dt><dd>${b.bibs.length}</dd></div><div><dt>Sommeil</dt><dd>${duree(b.dodo)}</dd></div><div><dt>Couches</dt><dd>${b.couches}</dd></div></dl></section>
    <section class="bloc">${b.liste.length ? `<ol class="fil">${[...b.liste].reverse().map(evenementHtml).join('')}</ol>` : `<div class="vide"><p>Rien de noté ce jour-là.</p><button class="bouton bouton--doux" data-a="menu">Noter quelque chose</button></div>`}</section>
    ${jeu ? `<section class="bloc"><h2>Sa semaine</h2><div class="carte">
      ${colonnes({ titre: 'Lait par jour', jours: sem, val: (x) => x.ml, dire: (v) => `${nb(v)} ml`, ton: 'rose', cle: 'lait', choisi: ui.graph?.lait || auj, repere: reperesLait()[0], echelle: 800, unite: (g) => g })}
      ${colonnes({ titre: 'Sommeil par jour', jours: sem, val: (x) => x.dodo / HEURE, dire: (v) => duree(v * HEURE), ton: 'violet', cle: 'dodo', choisi: ui.graph?.dodo || auj, echelle: 16, unite: (g) => `${g} h` })}
      <button class="lien" data-a="tableau">${ui.tableau ? 'Masquer le tableau' : 'Voir en tableau'}</button>
      ${ui.tableau ? `<table class="tableau"><thead><tr><th>Jour</th><th>Lait</th><th>Dodo</th><th>Couches</th></tr></thead><tbody>${[...sem].reverse().map((x) => `<tr><th>${deCle(x.k).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</th><td>${nb(x.ml)} ml</td><td>${duree(x.dodo)}</td><td>${x.couches}</td></tr>`).join('')}</tbody></table>` : ''}</div></section>` : ''}
    ${obs.length ? `<section class="bloc"><h2>Ce que dit votre carnet</h2><div class="carte carte--soleil"><ul class="liste">${obs.map((o) => `<li>${o}</li>`).join('')}</ul></div></section>` : ''}
    <button class="bouton bouton--contour bouton--large" data-a="medecin">${icone('partage')} Résumé pour le pédiatre</button>`;
}
export { TYPES, hm, h };
