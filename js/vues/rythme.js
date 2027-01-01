/* Rythme : ses 7 derniers jours, les courbes, les jours passés et ce que disent les notes. */
import { icone } from '../icones.js';
import { s, nb, bilan, derniersJours, jourActuel, observations, reperesLait } from '../commun.js';
import { HEURE, dateLongue, deCle, duree } from '../age.js';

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

export function rythme(ui) {
  const auj = jourActuel(), sem = derniersJours(7, auj).map((j) => bilan(j)), obs = observations();
  const tete = '<h2 class="titre-vue">Son rythme</h2>';
  if (!sem.some((x) => x.liste.length)) return `${tete}<div class="carte vide"><p>Les courbes arrivent dès les premières notes.</p><button class="bouton bouton--doux" data-a="menu">Noter quelque chose</button></div>`;
  return `${tete}<div class="carte">
      ${colonnes({ titre: 'Lait par jour', jours: sem, val: (x) => x.ml, dire: (v) => `${nb(v)} ml`, ton: 'rose', cle: 'lait', choisi: ui.graph?.lait || auj, repere: reperesLait()[0], echelle: 800, unite: (g) => g })}
      ${colonnes({ titre: 'Sommeil par jour', jours: sem, val: (x) => x.dodo / HEURE, dire: (v) => duree(v * HEURE), ton: 'violet', cle: 'dodo', choisi: ui.graph?.dodo || auj, echelle: 16, unite: (g) => `${g} h` })}</div>
    <section class="bloc"><h2>Jour par jour</h2><div class="lignes">${[...sem].reverse().filter((x) => x.liste.length).map((x) => `<button class="ligne" data-a="jour:${x.k}"><span><b>${x.k === auj ? 'Aujourd’hui' : deCle(x.k).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }).replace(/^./, (c) => c.toUpperCase())}</b><small>${nb(x.ml)} ml, ${duree(x.dodo)} de sommeil, ${s(x.couches, 'couche')}</small></span>${icone('chevron', 'ico--p')}</button>`).join('')}</div></section>
    <div class="lignes"><button class="ligne" data-a="evolution">${icone('dodo')}<span><b>Ses éveils et ses dodos</b><small>Tranche par tranche, jour après jour</small></span>${icone('chevron', 'ico--p')}</button></div>
    ${obs.length ? `<section class="bloc"><h2>Ce que disent vos notes</h2><div class="carte carte--soleil"><ul class="liste">${obs.map((o) => `<li>${o}</li>`).join('')}</ul></div></section>` : ''}
    <button class="bouton bouton--contour bouton--large" data-a="medecin">${icone('partage')} Résumé pour le pédiatre</button>`;
}
