/* Grandir : les conseils de son âge, la santé, les premières fois. */
import * as store from '../store.js';
import { icone } from '../icones.js';
import { h, s, nb, ageActuel, etape, profil } from '../commun.js';
import { ETAPES, SIGNES, RDV, PREMIERES } from '../contenu.js';
import { planDe, plage as duree } from '../tranches.js';
import { ajoutMois, cle, dateCourte, dateLongue, deCle, joursEntre, age } from '../age.js';
import { feuille, fermer, dire } from '../feuilles.js';
import { fee } from '../fees.js';
import { look } from '../commun.js';

const li = (l) => l.map((x) => `<li>${x}</li>`).join('');
const plage = (e) => (e.a > 36 ? 'dès 2 ans' : e.de >= 24 ? '2 ans' : e.de === 0 ? '0–1 mois' : `${e.de}–${e.a} mois`);

function chemin(e, act) {
  return `<div class="chemin" data-defile role="group" aria-label="Les étapes">${ETAPES.map((x) => { const quand = ETAPES.indexOf(x) - ETAPES.indexOf(act); return `<button class="astre ${quand < 0 ? 'astre--passe' : quand === 0 ? 'astre--la' : ''}" data-a="etape:${x.de}" aria-pressed="${x === e}">${icone('etoile')}<b>${plage(x)}</b></button>`; }).join('')}</div>`;
}

function sonAge(ui) {
  const act = etape(), e = ETAPES.find((x) => x.de === ui.etape) || act, i = ETAPES.indexOf(e) - ETAPES.indexOf(act);
  const poids = store.evenements('poids').filter((x) => x.kg).pop();
  const appert = i === 0 && poids && ageActuel().mois < 5 ? Math.round((poids.kg * 100 + 200) / 10) * 10 : 0;
  return `${chemin(e, act)}
    <section class="etape-tete etape-tete--${e.ailes}"><div class="etape-tete__fee">${fee(look(e))}</div><div><p>${i === 0 ? 'En ce moment' : i > 0 ? `À partir du ${dateCourte(ajoutMois(profil().naissance, e.de))}` : 'C’était avant'}</p><h2>${e.nom}</h2></div></section>
    <p class="chapeau">${e.accroche}</p>
    <dl class="reperes"><div><dt>Biberons</dt><dd>${e.lait.nb}</dd><dd>de ${e.lait.ml}</dd></div><div><dt>Lait par jour</dt><dd>${e.de >= 6 && e.de < 12 ? '500 ml' : `${e.lait.jour[0]}–${e.lait.jour[1]}`}</dd><dd>${e.de >= 6 && e.de < 12 ? 'au minimum' : 'ml environ'}</dd></div><div><dt>Sommeil</dt><dd>${e.sommeil}</dd><dd>sur 24 h</dd></div><div><dt>Éveil</dt><dd>${dur(e.eveil[0])}</dd><dd>à ${dur(e.eveil[1])} d’affilée</dd></div></dl>
    ${appert ? `<p class="info">À ${String(poids.kg).replace('.', ',')} kg, la règle d’Appert donne environ ${appert} à ${appert + 50} ml par jour. Une moyenne, pas un objectif.</p>` : ''}
    <section class="bloc"><h2>Ce qui change</h2><div class="carte carte--soleil"><ul class="liste">${li(e.nouveau)}</ul></div></section>
    <section class="bloc"><h2>On peut</h2><div class="carte carte--oui"><ul class="liste liste--oui">${li(e.oui)}</ul></div></section>
    <section class="bloc"><h2>On évite</h2><div class="carte carte--non"><ul class="liste liste--non">${li(e.non)}</ul></div></section>
    ${i === 0 ? `<button class="ligne ligne--carte" data-a="aller:accueil">${icone('maison')}<span><b>Sa journée type</b><small>Sur l’accueil, comparée à sa vraie journée</small></span>${icone('chevron', 'ico--p')}</button>` : `<section class="bloc"><h2>Sa journée type</h2><ol class="journee">${planDe(e).map((t) => `<li class="j--${t.quoi}"><span>${icone(t.quoi)}</span><div><p>${heures(t)}</p><b>${h(t.nom)}</b><p>${[t.eveil && `éveil ${duree(t.eveil)}`, t.dodo ? `dodo ${duree(t.dodo)}` : 'pas de dodo'].filter(Boolean).join(', ')}</p></div></li>`).join('')}</ol></section>`}
    ${e.de < 12 ? `<section class="bloc"><h2>Lire ses signaux</h2><div class="carte carte--lune"><h3>Elle a sommeil</h3><ul class="liste">${li(SIGNES.dodo)}</ul></div><div class="carte carte--soleil"><h3>C’est trop pour elle</h3><ul class="liste">${li(SIGNES.trop)}</ul><h3>Pour l’apaiser</h3><ol class="liste liste--nb">${li(SIGNES.calmer)}</ol></div></section>
    <section class="bloc"><h2>Le biberon, sans souci</h2><div class="carte"><ul class="liste">${li(SIGNES.biberon)}</ul></div></section>` : ''}
    ${e.de < 24 ? `<section class="bloc"><h2>Dormir en sécurité</h2><div class="carte carte--lune"><ul class="liste">${li(e.de < 6 ? SIGNES.securite : SIGNES.securite.slice(0, 4))}</ul></div></section>` : ''}
    <p class="petit">Repères croisés avec l’Assurance maladie, Santé publique France, l’Anses, la HAS et mpedia (pédiatres). Les durées d’éveil sont des repères d’usage. Votre pédiatre a toujours le dernier mot.</p>`;
}
const hr = (x) => { const m = Math.round((x % 24) * 60); return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
const heures = (t) => `${hr(t.de)} – ${hr(t.a)}`;
const dur = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`);

function sante() {
  const { naissance } = profil(), auj = cle(new Date());
  const pesees = store.evenements('poids').slice(-6).reverse();
  let prochainVu = false;
  return `<button class="ligne ligne--carte ligne--alerte" data-a="urgence">${icone('alerte')}<span><b>Quand appeler ?</b><small>Le 15, le médecin, une oreille pour vous</small></span>${icone('chevron', 'ico--p')}</button>
    <section class="bloc"><h2>Examens et vaccins</h2><ol class="rdvs">${RDV.map((r) => {
      const f = store.lireFiche(`rdv-${r.id}`), le = f?.quand ? f.quand.slice(0, 10) : ajoutMois(naissance, r.mois), j = joursEntre(auj, le);
      const proche = !f?.fait && !prochainVu && j > -45; if (proche) prochainVu = true;
      return `<li class="rdv ${f?.fait ? 'rdv--fait' : proche ? 'rdv--proche' : ''}"><button class="rdv__o" role="checkbox" aria-checked="${!!f?.fait}" aria-label="${r.titre}, fait" data-a="rdv-fait:${r.id}">${icone('ok')}</button><div><h3>${r.titre}</h3><p class="rdv__le">${f?.quand ? `Rendez-vous ${dateLongue(le)}${f.quand.length > 10 ? ` à ${f.quand.slice(11, 16).replace(':', ' h ')}` : ''}` : `à partir du ${dateCourte(le)} ${deCle(le).getFullYear()}`}</p>
        ${r.vaccins.length || r.reco.length ? `<ul class="liste">${li(r.vaccins)}${r.reco.map((x) => `<li>${x} <em class="reco">recommandé</em></li>`).join('')}</ul>` : ''}${r.note ? `<p class="petit">${r.note}</p>` : ''}
        ${f?.fait ? '' : `<button class="lien" data-a="rdv-date:${r.id}">${f?.quand ? 'Changer la date' : 'Noter le rendez-vous'}</button>`}</div></li>`;
    }).join('')}</ol><p class="petit">Calendrier en vigueur pour les bébés nés depuis 2025. Le carnet de santé et le médecin font foi. Demandez aussi où en est sa protection contre la bronchiolite.</p></section>
    <section class="bloc"><div class="bloc__tete"><h2>Poids et taille</h2><button class="lien" data-a="noter:poids">Ajouter</button></div>${pesees.length ? `<div class="carte"><table class="tableau"><thead><tr><th>Date</th><th>Âge</th><th>Poids</th><th>Taille</th></tr></thead><tbody>${pesees.map((e) => `<tr><th><button class="lien" data-a="corriger:${h(e.id)}">${new Date(e.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</button></th><td>${age(naissance, new Date(e.t)).texte.replace(/ et .*/, '').replace('semaines', 'sem.')}</td><td>${e.kg ? `${nb(e.kg)} kg` : ''}</td><td>${e.cm ? `${nb(e.cm)} cm` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="petit">Notez chaque pesée : l’estimation de lait s’ajuste à son poids.</p>'}</section>`;
}

function premieres() {
  const m = ageActuel().mois;
  const perso = store.toutes((f) => f.id.startsWith('prem-x-')).map((f) => [f.id.slice(5), f.nom, 0]);
  const tout = [...PREMIERES, ...perso].map(([id, nom, des]) => ({ id, nom, des, f: store.lireFiche(`prem-${id}`) }));
  const vecues = tout.filter((x) => x.f).sort((a, b) => (a.f.le < b.f.le ? 1 : -1)), avenir = tout.filter((x) => !x.f && x.des <= m + 2);
  return `<p class="chapeau">Chaque bébé a son rythme. Ici, on garde les souvenirs, on ne court pas après.</p>
    ${vecues.length ? `<ul class="medailles">${vecues.map((x) => `<li><button class="medaille" data-a="premiere:${h(x.id)}">${icone('etoile')}<b>${h(x.nom)}</b><small>${dateCourte(x.f.le)} ${x.f.le.slice(0, 4)}</small><small>à ${age(profil().naissance, deCle(x.f.le)).texte}</small></button></li>`).join('')}</ul>` : ''}
    <section class="bloc"><h2>${vecues.length ? 'Bientôt peut-être' : 'Pour commencer'}</h2><div class="lignes">${avenir.map((x) => `<button class="ligne" data-a="premiere:${h(x.id)}">${icone('etoile')}<span><b>${h(x.nom)}</b></span>${icone('plus', 'ico--p')}</button>`).join('')}<button class="ligne" data-a="premiere:nouvelle">${icone('crayon')}<span><b>Une autre première fois</b></span>${icone('plus', 'ico--p')}</button></div></section>`;
}

export function grandir(ui) {
  const p = ui.partie || 'age';
  return `<div class="choix choix--3" role="group" aria-label="Que voir ?">${[['age', 'Son âge'], ['sante', 'Santé'], ['premieres', 'Premières fois']].map(([k, t]) => `<button data-a="partie:${k}" aria-pressed="${k === p}">${t}</button>`).join('')}</div>${p === 'age' ? sonAge(ui) : p === 'sante' ? sante() : premieres()}`;
}

export function dateRdv(id) {
  const r = RDV.find((x) => x.id === id), f = store.lireFiche(`rdv-${id}`);
  feuille({ titre: r.titre, sous: 'Date et heure du rendez-vous', qui: 'florine', contenu: `<label class="champ"><span class="sr">Date et heure</span><input class="saisie" type="datetime-local" name="q" value="${f?.quand || `${ajoutMois(profil().naissance, r.mois)}T10:00`}"></label><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Garder</button></div>`,
    pret: (x) => x.querySelector('[data-ok]').addEventListener('click', () => { const q = x.querySelector('[name=q]').value; if (!q) return; store.poser(`rdv-${id}`, { quand: q, fait: f?.fait }); fermer(); dire('Rendez-vous noté pour vous deux'); }) });
}

export function editerPremiere(id, apres) {
  const nouvelle = id === 'nouvelle', f = nouvelle ? null : store.lireFiche(`prem-${id}`);
  const nom = f?.nom || PREMIERES.find(([k]) => k === id)?.[1];
  feuille({ titre: nouvelle ? 'Une première fois' : h(nom), sous: f ? '' : 'Un souvenir de plus dans ses étoiles', qui: 'solea',
    contenu: `${nouvelle ? '<label class="champ"><span class="champ__nom">Laquelle ?</span><input class="saisie" name="nom" maxlength="60" placeholder="Premier Noël"></label>' : ''}<label class="champ"><span class="champ__nom">Quel jour ?</span><input class="saisie" type="date" name="le" value="${f?.le || cle(new Date())}" max="${cle(new Date())}"></label><label class="champ"><span class="champ__nom">Un détail à garder</span><input class="saisie" name="mot" maxlength="200" value="${h(f?.mot)}" placeholder="Où, avec qui, sa tête…"></label>
      <div class="feuille__pied">${f ? `<button class="bouton bouton--doux" data-suppr aria-label="Retirer">${icone('poubelle')}</button>` : ''}<button class="bouton bouton--plein" data-ok>Garder ce souvenir</button></div>`,
    pret(x) {
      x.querySelector('[data-suppr]')?.addEventListener('click', () => { store.supprimer(f.id); fermer(); dire('Souvenir retiré', () => store.restaurer(f)); });
      x.querySelector('[data-ok]').addEventListener('click', () => {
        const titre = nouvelle ? x.querySelector('[name=nom]').value.trim() : nom; if (!titre) return dire('Donnez-lui un nom');
        const cl = nouvelle ? `x-${Date.now().toString(36)}` : id;
        store.poser(`prem-${cl}`, { nom: titre, le: x.querySelector('[name=le]').value || cle(new Date()), mot: x.querySelector('[name=mot]').value.trim() });
        fermer(); if (!f) apres?.(titre);
      });
    } });
}
export { s };
