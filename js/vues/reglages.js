/* Réglages, connexion des deux téléphones, image et fée personnalisées. */
import * as store from '../store.js';
import * as sync from '../sync.js';
import { icone } from '../icones.js';
import { h, profil, look, etape, reperesLait, LOOK, sonNom } from '../commun.js';
import { PEAUX, CHEVEUX, COIFFURES, fee } from '../fees.js';
import { feuille, fermer, dire } from '../feuilles.js';
import { cle, hm } from '../age.js';

const choix = (nom, liste, val) => `<div class="choix" role="group" data-choix="${nom}">${liste.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;
export const lireLocal = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };

export function etatSync() {
  const x = sync.statut;
  return { seul: 'Ce téléphone est seul pour l’instant', ok: `À jour, vérifié à ${hm(x.le || Date.now())}`, envoi: 'Envoi en cours', attente: x.message, horsligne: x.message, cle: x.message }[x.mode];
}

export function reglages(rafraichir) {
  const p = profil(), r = store.reglage('reperes', null), auto = reperesLait();
  feuille({
    titre: 'Réglages',
    contenu: `
      <section class="regl"><h3>Vos deux téléphones</h3><p class="petit" data-etat>${etatSync()}</p>
        ${sync.estConnecte() ? `<button class="bouton bouton--plein bouton--large" data-r="inviter">${icone('partage')} Inviter l’autre téléphone</button><button class="lien" data-r="couper">Déconnecter ce téléphone</button>` : `<button class="bouton bouton--plein bouton--large" data-r="relier">Relier les deux téléphones</button>`}</section>
      <section class="regl"><h3>Qui note, sur ce téléphone ?</h3><input class="saisie" name="moi" maxlength="20" value="${h(store.moi())}" aria-label="Votre nom"></section>
      <section class="regl"><h3>Elle</h3><div class="deux"><label class="champ"><span class="champ__nom">Prénom</span><input class="saisie" name="nom" maxlength="30" value="${h(p.nom)}"></label><label class="champ"><span class="champ__nom">Née le</span><input class="saisie" type="date" name="nee" value="${p.naissance}" max="${cle(new Date())}"></label></div></section>
      <section class="regl"><h3>Lait par jour</h3><p class="petit">Laissez vide pour suivre son âge (${auto[0]} à ${auto[1]} ml). Sinon, le repère de votre pédiatre.</p><div class="deux"><label class="champ"><span class="champ__nom">De (ml)</span><input class="saisie" name="mini" inputmode="numeric" value="${r?.[0] || ''}"></label><label class="champ"><span class="champ__nom">À (ml)</span><input class="saisie" name="maxi" inputmode="numeric" value="${r?.[1] || ''}"></label></div></section>
      <section class="regl"><h3>Sa journée commence à</h3>${choix('debut', [[0, 'Minuit'], [6, '6 h'], [7, '7 h'], [8, '8 h']], p.debut)}</section>
      <section class="regl"><h3>Votre fée</h3><button class="bouton bouton--doux bouton--large" data-r="fee">Choisir sa coiffure et ses couleurs</button><button class="bouton bouton--doux bouton--large" data-r="photo">${store.reglage('photo') ? 'Changer l’image d’accueil' : 'Mettre votre propre image'}</button>${store.reglage('photo') ? '<button class="lien" data-r="sans-photo">Revenir à la fée</button>' : ''}</section>
      <section class="regl"><h3>Mode veilleuse</h3>${choix('theme', [['auto', 'De 21 h à 7 h'], ['jour', 'Jamais'], ['nuit', 'Toujours']], lireLocal('pf-theme', 'auto'))}</section>
      <section class="regl"><h3>Animations</h3>${choix('magie', [['oui', 'Pleines de magie'], ['non', 'Calmes']], lireLocal('pf-magie', 'oui'))}</section>
      <section class="regl"><h3>Sauvegarde</h3><div class="deux"><button class="bouton bouton--doux" data-r="exporter">Exporter</button><label class="bouton bouton--doux">Importer<input type="file" accept="application/json,.json" class="sr" data-importer></label></div></section>
      <input type="file" accept="image/*" class="sr" data-photo tabindex="-1" aria-label="Choisir une image">
      <div class="feuille__pied"><button class="bouton bouton--plein" data-ok>C’est tout bon</button></div>`,
    pret(f) {
      const v = (n) => f.querySelector(`[name=${n}]`).value.trim();
      const garder = () => {
        if (v('moi')) store.devenir(v('moi'));
        const nee = v('nee') || p.naissance;
        if (v('nom') !== p.nom || nee !== p.naissance) store.regler('profil', { nom: v('nom'), naissance: nee });
        const a = parseInt(v('mini'), 10), b = parseInt(v('maxi'), 10), n = a > 0 && b >= a ? [a, b] : null;
        if (JSON.stringify(n) !== JSON.stringify(r)) { if (n) store.regler('reperes', n); else if (r) store.supprimer('reperes'); }
        rafraichir();
      };
      f.querySelectorAll('[data-choix]').forEach((z) => z.addEventListener('click', (e) => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        z.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b));
        if (z.dataset.choix === 'debut') store.regler('debut', +b.dataset.v); else localStorage.setItem(`pf-${z.dataset.choix}`, b.dataset.v);
        rafraichir();
      }));
      f.addEventListener('click', (e) => {
        const quoi = e.target.closest('[data-r]')?.dataset.r; if (!quoi) return;
        if (quoi === 'photo') { f.querySelector('[data-photo]').click(); return; }
        garder();
        if (quoi === 'relier') relier(); if (quoi === 'inviter') inviter(); if (quoi === 'fee') habiller();
        if (quoi === 'couper') { sync.deconnecter(); fermer(); dire('Téléphone déconnecté, le carnet reste ici'); }
        if (quoi === 'sans-photo') { store.supprimer('photo'); fermer(); }
        if (quoi === 'exporter') telecharger(`petite-fee-${cle(new Date())}.json`, store.exporter());
      });
      f.querySelector('[data-photo]').addEventListener('change', async (e) => { const x = e.target.files[0]; if (!x) return; try { store.regler('photo', await reduire(x)); fermer(); dire('Votre image est en place, sur vos deux téléphones'); } catch { dire('Cette image ne s’ouvre pas, essayez-en une autre'); } });
      f.querySelector('[data-importer]').addEventListener('change', async (e) => { const x = e.target.files[0]; if (!x) return; try { const n = store.importer(await x.text()); fermer(); dire(`${n} fiches ajoutées au carnet`); } catch (err) { dire(err.message.startsWith('Ce fichier') ? err.message : 'Ce fichier est illisible'); } });
      f.querySelector('[data-ok]').addEventListener('click', () => { garder(); fermer(); });
    },
  });
}

/** Image personnelle : réduite sur le téléphone, rangée dans le carnet privé, jamais dans le code du site. */
async function reduire(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 720 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const w = c.toDataURL('image/webp', 0.85); // garde la transparence ; Safari rend du PNG s'il ne sait pas faire
    if (w.startsWith('data:image/webp')) return w;
    const png = c.toDataURL('image/png');
    return png.length < 600000 ? png : c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
export function telecharger(nom, texte) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texte], { type: 'application/json' })); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/* --- Habiller la fée -------------------------------------------------------- */
function habiller() {
  let l = { ...LOOK, ...store.reglage('look', {}) };
  const rond = (nom, table, val) => `<div class="teintes" role="group" aria-label="${{ peau: 'Peau', cheveux: 'Couleur des cheveux' }[nom]}">${Object.entries(table).map(([k, [a, b]]) => `<button type="button" class="teinte" data-look="${nom}:${k}" aria-label="${k}" aria-pressed="${k === val}" style="background:linear-gradient(${a},${b})"></button>`).join('')}</div>`;
  feuille({
    titre: 'Votre fée', sous: 'Ses ailes et sa tenue, elles, grandissent avec votre fille',
    contenu: `<div class="cabine"></div><p class="champ__nom">Coiffure</p><div class="puces">${Object.entries(COIFFURES).map(([k, t]) => `<button type="button" class="puce" data-look="coiffure:${k}" aria-pressed="${k === l.coiffure}">${t}</button>`).join('')}</div><p class="champ__nom">Cheveux</p>${rond('cheveux', CHEVEUX, l.cheveux)}<p class="champ__nom">Peau</p>${rond('peau', PEAUX, l.peau)}<div class="feuille__pied"><button class="bouton bouton--plein" data-ok>C’est elle</button></div>`,
    pret(f) {
      const dessine = () => { f.querySelector('.cabine').innerHTML = fee({ ...look(etape()), ...l }); };
      dessine();
      f.addEventListener('click', (e) => { const b = e.target.closest('[data-look]'); if (!b) return; const [n, v] = b.dataset.look.split(':'); l = { ...l, [n]: v }; f.querySelectorAll(`[data-look^="${n}:"]`).forEach((x) => x.setAttribute('aria-pressed', x === b)); dessine(); });
      f.querySelector('[data-ok]').addEventListener('click', () => { store.regler('look', l); fermer(); });
    },
  });
}

/* --- Relier les deux téléphones ---------------------------------------------- */
const LIEN_DEPOT = `https://github.com/new?name=${sync.DEPOT}&visibility=private&description=${encodeURIComponent('Le carnet de notre petite fée (données privées)')}`;
const LIEN_CLE = `https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Petite Fee')}&description=${encodeURIComponent('Synchro du carnet entre nos deux telephones')}&expires_in=none&contents=write`;
export function relier(code = '') {
  feuille({
    titre: 'Relier vos deux téléphones', sous: 'Une seule fois, sur un seul téléphone. Environ trois minutes.', qui: 'solea',
    contenu: `<ol class="etapes">
        <li><b>Un tiroir privé pour le carnet</b><p>Sur GitHub, vérifiez que « Private » est coché, puis « Create repository ».</p><a class="bouton bouton--doux" href="${LIEN_DEPOT}" target="_blank" rel="noopener">Créer le dépôt privé</a></li>
        <li><b>Une clé qui n’ouvre que ce tiroir</b><p>Dans « Repository access », choisissez « Only select repositories », puis <b>${sync.DEPOT}</b>. Descendez, « Generate token », et copiez la clé.</p><a class="bouton bouton--doux" href="${LIEN_CLE}" target="_blank" rel="noopener">Créer la clé</a></li>
        <li><b>On colle la clé ici</b><input class="saisie" name="cle" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" value="${h(code)}" aria-label="Clé GitHub"></li></ol>
      <p class="petit">Déjà relié sur l’autre téléphone ? Demandez-lui le lien d’invitation et collez-le ici.</p>
      <p class="erreur" role="alert" hidden></p><div class="feuille__pied"><button class="bouton bouton--plein" data-ok>Relier</button></div>`,
    pret(f) {
      const ok = f.querySelector('[data-ok]'), err = f.querySelector('.erreur');
      ok.addEventListener('click', async () => {
        err.hidden = true; ok.disabled = true; ok.textContent = 'Vérification…';
        const val = f.querySelector('[name=cle]').value;
        try { await sync.connecter(sync.lireCode(val) || { t: val }); fermer(); inviter(true); }
        catch (e) { err.textContent = e.message; err.hidden = false; ok.disabled = false; ok.textContent = 'Relier'; }
      });
    },
  });
}
export function inviter(neuf) {
  const lien = sync.lienInvitation();
  feuille({
    titre: neuf ? 'C’est relié' : 'Inviter l’autre téléphone', sous: 'Envoyez-lui ce lien par message. À lui, et à personne d’autre.', qui: 'solea',
    contenu: `<p>Ce lien contient la clé du carnet : celui qui l’a peut tout lire et tout modifier.</p><button class="bouton bouton--plein bouton--large" data-envoyer>${icone('partage')} Envoyer le lien</button><button class="bouton bouton--doux bouton--large" data-copier>Copier le lien</button>
      <div class="encart encart--soleil"><b>Sur iPhone</b> : une fois le lien ouvert dans Safari, « Partager », puis « Sur l’écran d’accueil ». Si l’app demande un code en s’ouvrant, on y colle le même lien.</div>`,
    pret(f) {
      const copier = async () => { try { await navigator.clipboard.writeText(lien); dire('Lien copié'); } catch { prompt('Copiez ce lien :', lien); } };
      f.querySelector('[data-copier]').addEventListener('click', copier);
      f.querySelector('[data-envoyer]').addEventListener('click', async () => { if (!navigator.share) return copier(); try { await navigator.share({ title: 'Petite Fée', text: `Le carnet de ${sonNom() === 'Notre petite fée' ? 'notre petite fée' : sonNom()}`, url: lien }); } catch { /* fermé */ } });
    },
  });
}
