/* Première ouverture : trois questions, puis la magie. */
import * as store from '../store.js';
import * as sync from '../sync.js';
import { fee, CLUB } from '../fees.js';
import { h } from '../commun.js';
import { cle, age } from '../age.js';

const iOS = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installee = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
/* Android et ordinateur : le navigateur prévient quand il sait installer l'app d'un seul geste. */
let invite = null;
let quandInstallable = () => {};
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; quandInstallable(); });
addEventListener('appinstalled', () => { invite = null; quandInstallable(); });
export const peutInstaller = () => !!invite;
export async function installerIci() { const e = invite; invite = null; await e?.prompt(); quandInstallable(); }
const GESTE = 'Touchez <b>Partager</b> (parfois rangé derrière <b>•••</b>), puis <b>Sur l’écran d’accueil</b>. Ouvrez ensuite l’icône Petite Fée.';
const LOGO = '<img class="bv__logo" src="icones/icone-192.png" width="84" height="84" alt="">';

export const surInstallable = (fn) => { quandInstallable = fn; };

export function bienvenue(zone, fini) {
  const suite = quandInstallable;
  let code = sync.lireCode(location.hash);
  let moi = store.moi();
  zone.hidden = false;
  zone.innerHTML = `<div class="bv__fees" aria-hidden="true"><div>${fee(CLUB.selene)}</div><div>${fee(CLUB.lactea)}</div><div>${fee(CLUB.ondine)}</div></div><div class="bv__carte"></div>`;
  const carte = zone.querySelector('.bv__carte');
  const vers = (html, brancher) => { carte.innerHTML = html; carte.animate?.([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' }); brancher(carte); };

  const accueil = () => vers(`<h1>Petite Fée</h1><p>Le carnet de votre fille, à deux : biberons, dodos, couches, et les conseils de son âge.</p>
      <button class="bouton bouton--plein bouton--large" data-installer hidden>Installer l’app</button><button class="bouton bouton--plein bouton--large" data-go>Commencer</button><button class="lien" data-code>J’ai reçu un lien</button>`, (c) => {
    const b = c.querySelector('[data-installer]'), go = c.querySelector('[data-go]');
    const montrer = () => { b.hidden = !invite; go.classList.toggle('bouton--plein', !invite); go.classList.toggle('bouton--doux', !!invite); };
    quandInstallable = montrer; montrer();
    b.onclick = installerIci;
    c.querySelector('[data-go]').onclick = () => qui(elle);
    c.querySelector('[data-code]').onclick = coller;
  });
  const coller = () => vers(`<h1>Votre lien</h1><p>Collez le lien reçu : tout le carnet arrive avec.</p><textarea class="saisie" rows="3" aria-label="Lien d’invitation" placeholder="https://…"></textarea><p class="erreur" role="alert" hidden></p><button class="bouton bouton--plein bouton--large" data-go>Rejoindre</button><button class="lien" data-retour>Retour</button>`, (c) => {
    const champ = c.querySelector('textarea');
    champ.addEventListener('focus', async () => { if (!champ.value) try { const t = await navigator.clipboard.readText(); if (sync.lireCode(t)) champ.value = t; } catch { /* pas d'accès */ } }, { once: true });
    c.querySelector('[data-retour]').onclick = accueil;
    c.querySelector('[data-go]').onclick = () => { code = sync.lireCode(champ.value); if (code) return qui(rejoindre); const e = c.querySelector('.erreur'); e.textContent = 'Ce lien est incomplet. Demandez à l’autre de vous le renvoyer.'; e.hidden = false; };
  });
  const qui = (suite) => vers(`<h1>Vous êtes ?</h1><p>Pour savoir qui a noté quoi.</p><div class="deux"><button class="gros-choix" data-n="Maman"><span>Maman</span></button><button class="gros-choix" data-n="Papa"><span>Papa</span></button></div><label class="champ"><span class="champ__nom">Ou un autre nom</span><input class="saisie" maxlength="20" value="${h(moi && !['Maman', 'Papa'].includes(moi) ? moi : '')}" enterkeyhint="next"></label><button class="bouton bouton--plein bouton--large" data-go>Continuer</button>`, (c) => {
    const ok = (n) => { if (!n) return c.querySelector('input').focus(); moi = n; store.devenir(n); suite(); };
    c.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => ok(b.dataset.n); });
    c.querySelector('[data-go]').onclick = () => ok(c.querySelector('input').value.trim());
  });
  const elle = () => vers(`<h1>Et elle ?</h1><p>Sa date de naissance règle les repères, les conseils et les vaccins.</p><label class="champ"><span class="champ__nom">Née le</span><input class="saisie" type="date" name="nee" max="${cle(new Date())}"></label><label class="champ"><span class="champ__nom">Son prénom (facultatif)</span><input class="saisie" name="nom" maxlength="30"></label><p class="erreur" role="alert" hidden></p><button class="bouton bouton--plein bouton--large" data-go>Ouvrir son carnet</button>`, (c) => {
    c.querySelector('[data-go]').onclick = () => {
      const nee = c.querySelector('[name=nee]').value, e = c.querySelector('.erreur');
      if (!nee || age(nee).jours < 0) { e.textContent = 'Choisissez sa date de naissance.'; e.hidden = false; return; }
      store.regler('profil', { naissance: nee, nom: c.querySelector('[name=nom]').value.trim() }); terminer();
    };
  });
  const rejoindre = () => vers('<h1>Un instant…</h1><p>Le carnet arrive, page après page.</p><span class="tourne"></span>', async (c) => {
    try {
      await sync.connecter(code);
      history.replaceState(null, '', location.pathname);
      if (store.reglage('profil')) terminer(); else elle();
    } catch (e) { c.innerHTML = `<h1>Ça n’a pas marché</h1><p class="erreur">${h(e.message)}</p><button class="bouton bouton--plein bouton--large">Réessayer</button><button class="lien">Utiliser un autre lien</button>`; const [a, b] = c.querySelectorAll('button'); a.onclick = rejoindre; b.onclick = coller; }
  });
  /* iPhone : l'icône d'accueil a sa propre mémoire. Sans manifeste, elle garde l'adresse, donc l'invitation. */
  const installer = () => { document.querySelector('link[rel=manifest]')?.remove(); vers(`${LOGO}<h1>Une app, une vraie</h1><p>${GESTE}</p><button class="bouton bouton--doux bouton--large" data-copier>Copier le lien, au cas où</button><button class="lien" data-go>Rester dans Safari</button>`, (c) => { c.querySelector('[data-copier]').onclick = async (e) => { try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Lien copié'; } catch { /* */ } }; c.querySelector('[data-go]').onclick = () => qui(rejoindre); }); };
  const installerDAbord = () => vers(`${LOGO}<h1>Installez l’app</h1><p>${GESTE}</p><p class="petit">À faire avant de commencer : l’icône garde son propre carnet, séparé de cette page.</p><button class="lien" data-go>Continuer sans installer</button>`, (c) => { c.querySelector('[data-go]').onclick = accueil; });

  const terminer = () => { zone.classList.add('part'); setTimeout(() => { zone.hidden = true; zone.innerHTML = ''; zone.classList.remove('part'); }, 300); quandInstallable = suite; fini(); };
  if (code && store.reglage('profil') && store.moi() && sync.codeActuel() === code) { history.replaceState(null, '', location.pathname); terminer(); }
  else if (code && iOS && !installee) installer();
  else if (code) qui(rejoindre);
  else if (iOS && !installee && !store.reglage('profil')) installerDAbord();
  else accueil();
}
