/* Être prévenu : activer sur ce téléphone, et choisir quand. */
import { icone } from '../icones.js';
import { h, sonNom } from '../commun.js';
import { hm } from '../age.js';
import { court } from '../tranches.js';
import { aSuivre } from '../reel.js';
import { feuille, fermer, dire } from '../feuilles.js';
import * as N from '../avis.js';

const QUOI = { sommeil: 'Fenêtre de sommeil', eveil: 'Fenêtre d’éveil' };
/** La prochaine, en une phrase. */
export function laProchaine() {
  const p = N.prochain(); if (!p) return 'Notez un réveil ou un dodo : la prochaine fenêtre s’affichera ici.';
  if (p.tu === 'passe') return `${QUOI[p.quoi]} depuis ${hm(p.vers)} environ.`;
  return `${QUOI[p.quoi]} vers ${hm(p.vers)}${p.tu === 'nuit' ? ', sans notification la nuit' : p.a < p.vers ? `, notification à ${hm(p.a)}` : ''}.`;
}
const ligne = (b, s, cl = '') => `<button class="ligne ${cl}" data-a="avis">${icone('cloche')}<span><b>${b}</b><small>${s}</small></span>${icone('chevron', 'ico--p')}</button>`;
/** Sur l'accueil, tant que ce téléphone n'a pas répondu. */
export const proposerAvis = () => (['a-voir', 'installer'].includes(N.etatIci()) ? ligne('Recevoir les notifications', 'Pour son dodo et pour son réveil', 'ligne--carte ligne--lien') : '');
export const ligneAvis = () => (N.service() ? ligne('Notifications', N.etatIci() === 'oui' ? laProchaine() : 'Pas activées sur ce téléphone') : '');

const ETATS = {
  'a-voir': ['', 'Activer sur ce téléphone'], non: ['', 'Activer sur ce téléphone'],
  refuse: ['Elles sont bloquées dans votre téléphone. Ouvrez Réglages, Notifications, Petite Fée, puis autorisez-les.', ''],
  installer: ['Sur iPhone, il faut ouvrir Petite Fée depuis son icône sur l’écran d’accueil, pas depuis Safari.', ''],
  impossible: ['Ce téléphone ou ce navigateur ne sait pas recevoir de notifications. Sur iPhone, il faut au moins iOS 16.4.', ''],
};
const choix = (nom, l, v) => `<div class="puces" data-choix="${nom}">${l.map(([x, t]) => `<button type="button" class="puce" data-v="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</div>`;
const INSTALLER = 'https://deploy.workers.cloudflare.com/?url=https://github.com/lokmanel/Nour/tree/main/service';
/** Une seule fois, par un seul parent : brancher le mini-service. */
function brancher() {
  feuille({
    titre: 'Notifications', sous: 'À faire une seule fois, pour vos deux téléphones', qui: 'selene',
    contenu: `<p>Pour prévenir à l’heure, même quand l’app est fermée, il faut un petit service gratuit à votre nom, chez Cloudflare.</p>
      <div class="champ"><span class="champ__nom">1. L’installer</span><a class="bouton bouton--doux bouton--large" href="${INSTALLER}" target="_blank" rel="noopener">Ouvrir Cloudflare</a><p class="petit">Créez un compte gratuit, puis validez en laissant tout comme proposé.</p></div>
      <label class="champ"><span class="champ__nom">2. Coller son adresse</span><input class="saisie" name="adresse" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://….workers.dev"></label>
      <p class="erreur" role="alert" hidden></p><button type="button" class="bouton bouton--plein bouton--large" data-brancher>${icone('cloche')} Relier</button>`,
    pret(f) {
      const err = f.querySelector('.erreur'), b = f.querySelector('[data-brancher]');
      b.addEventListener('click', async () => {
        b.disabled = true; err.hidden = true; const e = await N.brancher(f.querySelector('[name=adresse]').value); b.disabled = false;
        if (!e) { dire('Service relié'); avis(); return; }
        err.textContent = e === 'forme' ? 'L’adresse finit par .workers.dev. Copiez-la en entier, puis recollez-la.' : 'Cette adresse ne répond pas. Le service met parfois une minute à démarrer : réessayez.'; err.hidden = false;
      });
    },
  });
}
export function avis() {
  if (!N.service()) { brancher(); return; }
  const e = N.etatIci(), r = N.reglages(), [mot, bouton] = ETATS[e] || [];
  feuille({
    titre: 'Notifications', sous: 'Ses fenêtres de sommeil et d’éveil', qui: 'selene',
    contenu: `${e === 'oui' ? `<p class="encart encart--soleil"><b>Activées sur ce téléphone.</b><br>${laProchaine()}</p><div class="deux"><button type="button" class="bouton bouton--doux" data-essai>Faire un essai</button><button type="button" class="bouton bouton--doux" data-stop>Arrêter ici</button></div>`
      : `<p>Quand ${h(sonNom())} est réveillée, l’app vous prévient avant la fin de sa fenêtre d’éveil : c’est bientôt le moment du dodo. Quand elle dort, elle vous prévient avant l’heure habituelle de son réveil.</p>${mot ? `<p class="encart">${mot}</p>` : `<button type="button" class="bouton bouton--plein bouton--large" data-oui>${icone('cloche')} ${bouton}</button>`}${e === 'a-voir' ? '<button type="button" class="lien" data-non>Pas sur ce téléphone</button>' : ''}`}
      <p class="erreur" role="alert" hidden></p>
      <div class="champ"><span class="champ__nom">Me prévenir</span>${choix('avant', [[0, 'À l’heure'], [5, '5 min avant'], [10, '10 min avant'], [15, '15 min avant'], [20, '20 min avant']], r.avant)}</div>
      <div class="champ"><span class="champ__nom">Sa fenêtre d’éveil</span>${choix('fenetre', [[0, 'Selon son rythme'], [60, '1 h'], [75, '1 h 15'], [90, '1 h 30'], [105, '1 h 45'], [120, '2 h'], [150, '2 h 30'], [180, '3 h']], r.fenetre)}<p class="petit" data-durees></p></div>
      <div class="champ"><span class="champ__nom">La nuit, de 23 h à 7 h</span>${choix('nuit', [[0, 'Silence'], [1, 'Prévenir aussi']], r.nuit)}</div>
      <p class="petit">Ces réglages valent pour vos deux téléphones, mais chacun active le sien. Le calcul part de vos notes : sans réveil ou dodo noté, rien ne sonne. Le texte part chiffré : le service ne peut pas le lire.</p>`,
    pret(f) {
      const err = f.querySelector('.erreur'), non = (t) => { err.textContent = t; err.hidden = false; };
      const durees = () => { f.querySelector('[data-durees]').textContent = N.reglages().fenetre ? 'La même pour toutes ses tranches.' : `${aSuivre().map((x) => `${x.nom} ${court(N.durees(x.cle).eveil)}`).join(', ')}.`; };
      durees();
      f.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-v]'), z = b?.closest('[data-choix]'); if (!z) return;
        z.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); N.regler({ [z.dataset.choix]: +b.dataset.v }); durees();
        const p = f.querySelector('.encart--soleil'); if (p) p.innerHTML = `<b>Activées sur ce téléphone.</b><br>${laProchaine()}`;
      });
      f.querySelector('[data-non]')?.addEventListener('click', () => { N.pasIci(); fermer(); dire('D’accord. C’est dans les réglages si vous changez d’avis'); });
      f.querySelector('[data-oui]')?.addEventListener('click', async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try { if (await N.activer()) { dire('Notifications activées'); avis(); } else if (N.etatIci() === 'refuse') avis(); else non('Le téléphone n’a pas donné son accord. Touchez encore le bouton, puis « Autoriser ».'); } catch { non('L’activation a échoué. Vérifiez le réseau, puis réessayez.'); } finally { b.disabled = false; }
      });
      f.querySelector('[data-stop]')?.addEventListener('click', async () => { await N.arreter().catch(() => {}); dire('Plus de notifications sur ce téléphone'); avis(); });
      f.querySelector('[data-essai]')?.addEventListener('click', async (ev) => {
        const b = ev.currentTarget; b.disabled = true; b.textContent = 'Envoi…';
        try { await N.essayer(); b.textContent = 'Envoyé, regardez'; } catch { b.textContent = 'Faire un essai'; non('L’essai n’est pas parti. Vérifiez le réseau, puis réessayez.'); } finally { setTimeout(() => { b.disabled = false; b.textContent = 'Faire un essai'; }, 8000); }
      });
    },
  });
}
