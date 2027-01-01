/* Réglages, connexion des deux téléphones, image et fée personnalisées. */
import * as store from '../store.js';
import * as sync from '../sync.js';
import { etatIci } from '../avis.js';
import { avis } from './avis.js';
import { icone } from '../icones.js';
import { h, profil, look, etape, reperesLait, LOOK } from '../commun.js';
import { generate } from '../tiers/qr.js';
import { PEAUX, CHEVEUX, COIFFURES, fee } from '../fees.js';
import { feuille, fermer, dire } from '../feuilles.js';
import { cle, hm } from '../age.js';

const choix = (nom, liste, val) => `<div class="choix" role="group" data-choix="${nom}">${liste.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;
export const lireLocal = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };

export function etatSync() {
  const x = sync.statut;
  return { seul: 'Ce téléphone est seul pour l’instant', ok: `À jour, vérifié à ${hm(x.le || Date.now())}`, envoi: 'Synchronisation…', horsligne: x.message }[x.mode];
}

export function reglages(rafraichir) {
  const p = profil(), r = store.reglage('reperes', null), auto = reperesLait();
  feuille({
    titre: 'Réglages',
    contenu: `
      <section class="regl"><h3>Vos deux téléphones</h3><p class="petit" data-etat>${etatSync()}</p>
        ${sync.accompagne() ? `<p>Dans ce carnet : <b>${[...new Set(sync.telephones().map((t) => t.nom))].map(h).join(', ')}</b></p>` : ''}<button class="bouton ${sync.accompagne() ? 'bouton--doux' : 'bouton--plein'} bouton--large" data-r="inviter">${icone('partage')} ${sync.accompagne() ? 'Inviter un autre téléphone' : 'Inviter l’autre parent'}</button>${sync.estConnecte() ? '<button class="lien" data-r="couper">Arrêter le partage sur ce téléphone</button>' : ''}</section>
      <section class="regl"><h3>Qui note, sur ce téléphone ?</h3><input class="saisie" name="moi" maxlength="20" value="${h(store.moi())}" aria-label="Votre nom"></section>
      <section class="regl"><h3>Notifications</h3><p class="petit">${{ oui: 'Activées sur ce téléphone', brancher: 'Pas encore installées' }[etatIci()] || 'Pas activées sur ce téléphone'}</p><button class="bouton bouton--doux bouton--large" data-r="avis">${icone('cloche')} ${etatIci() === 'oui' ? 'Les régler' : 'Installer ou activer'}</button></section>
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
        if (v('moi') && v('moi') !== store.moi()) { store.devenir(v('moi')); sync.sePresenter(); }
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
        if (quoi === 'inviter') inviter(); if (quoi === 'fee') habiller(); if (quoi === 'avis') avis();
        if (quoi === 'couper') { sync.deconnecter(); fermer(); dire('Partage arrêté, le carnet reste sur ce téléphone'); }
        if (quoi === 'sans-photo') { store.supprimer('photo'); fermer(); }
        if (quoi === 'exporter') telecharger(`petite-fee-${cle(new Date())}.json`, store.exporter());
      });
      f.querySelector('[data-photo]').addEventListener('change', async (e) => { const x = e.target.files[0]; if (!x) return; try { store.regler('photo', await reduire(x)); fermer(); dire('Votre image est en place, sur vos deux téléphones'); } catch { dire('Cette image ne s’ouvre pas, essayez-en une autre'); } });
      f.querySelector('[data-importer]').addEventListener('change', async (e) => { const x = e.target.files[0]; if (!x) return; try { const n = store.importer(await x.text()); fermer(); dire(`${n} fiches ajoutées au carnet`); } catch (err) { dire(err.message.startsWith('Ce fichier') ? err.message : 'Ce fichier est illisible'); } });
      f.querySelector('[data-ok]').addEventListener('click', () => { garder(); fermer(); });
    },
  });
}

/** Image personnelle : réduite sur le téléphone, puis chiffrée comme le reste. Jamais dans le code du site. */
const LOURD = 200000;
async function reduire(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image(); img.src = url; await img.decode();
    for (const taille of [720, 560, 420, 300]) {
      const k = Math.min(1, taille / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
      const w = c.toDataURL('image/webp', 0.85); // Safari rend du PNG s'il ne sait pas faire
      if (w.startsWith('data:image/webp') && w.length < LOURD) return w;
      const png = c.toDataURL('image/png'); if (png.length < LOURD) return png;
      const p = x.getImageData(0, 0, c.width, c.height).data; let plein = true;
      for (let i = 3; i < p.length && plein; i += 4) if (p[i] < 250) plein = false;
      if (plein) { const j = c.toDataURL('image/jpeg', 0.82); if (j.length < LOURD) return j; }
    }
    throw new Error('trop lourde');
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

/* --- Inviter l'autre parent -------------------------------------------------- */
function dessinQr(texte) {
  const q = generate(texte), n = q.size; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="QR code de l’invitation" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#2b0f4a"/></svg>`;
}
export function inviter() {
  const f = feuille({
    titre: 'Inviter l’autre parent', sous: 'Un carnet, deux téléphones, à jour en direct', qui: 'solea',
    contenu: '<div class="invite"><span class="tourne"></span><p>Je prépare votre carnet partagé…</p></div>',
    apres: () => arret?.(),
  });
  const z = f.querySelector('.invite');
  let arret = null;
  const pret = () => {
    const lien = sync.lienInvitation(), deja = sync.accompagne();
    z.innerHTML = `<p class="invite__dit">Vous êtes côte à côte ? <b>L’autre téléphone scanne ce code avec son appareil photo.</b></p><div class="invite__qr">${dessinQr(lien)}</div>
      <button class="bouton bouton--plein bouton--large" data-envoyer>${icone('partage')} Envoyer le lien</button><button class="lien" data-copier>Copier le lien</button>
      <p class="petit">Le lien ouvre tout le carnet : envoyez-le seulement à l’autre parent. Vos notes voyagent chiffrées par des relais publics gratuits, et seuls vos téléphones ont la clé.</p>`;
    const copier = async () => { try { await navigator.clipboard.writeText(lien); dire('Lien copié'); } catch { const c = document.createElement('input'); c.className = 'saisie'; c.readOnly = true; c.value = lien; z.append(c); c.select(); dire('Copiez le lien affiché en bas'); } };
    z.querySelector('[data-copier]').addEventListener('click', copier);
    z.querySelector('[data-envoyer]').addEventListener('click', async () => { if (!navigator.share) return copier(); try { await navigator.share({ title: 'Petite Fée', text: 'Le carnet de notre fille, à deux :', url: lien }); } catch { /* fermé */ } });
    // Dès que l'autre arrive, on le dit.
    arret = store.sur(() => {
      if (deja || !sync.accompagne()) return;
      arret(); arret = null;
      const qui = sync.telephones().filter((t) => t.nom !== store.moi()).map((t) => t.nom).pop() || 'L’autre téléphone';
      z.innerHTML = `<div class="invite__ok">${fee({ ...look(etape()) })}</div><h3>${h(qui)} a rejoint le carnet</h3><p>Tout ce que l’un note apparaît chez l’autre, en direct.</p><button class="bouton bouton--plein bouton--large" data-ferme>Parfait</button>`;
    });
  };
  const lancer = () => sync.creer().then(pret).catch((e) => { z.innerHTML = `<p class="erreur">${h(e.message)}</p><button class="bouton bouton--plein bouton--large">Réessayer</button>`; z.querySelector('button').onclick = () => { z.innerHTML = '<span class="tourne"></span>'; lancer(); }; });
  lancer();
}
