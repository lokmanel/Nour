/* ==========================================================================
   Petite Fée : démarrage, navigation, ciel, et réaction à ce qui change.
   ========================================================================== */
import * as store from './store.js';
import * as sync from './sync.js';
import { cle, joursEntre, journee, debutJournee } from './age.js';
import { fee, portrait } from './fees.js';
import { h, sonNom, ageActuel, etape, look, profil, suivi, jourActuel, TYPES } from './commun.js';
import { ETAPES } from './contenu.js';
import { preparer, paillettes, paillettesSur, envol, transformation, reduit } from './magie.js';
import { noter, urgence, endormir, reveiller, reprendre, dire, surNote, feuilleOuverte } from './feuilles.js';
import { accueil, trancheVive, resumeMedecin } from './vues/accueil.js';
import { rythme } from './vues/rythme.js';
import { adapter, nouvelle } from './vues/journee.js';
import { ouvrirTranche, ouvrirEveil, noterDans, baguette } from './vues/tranche.js';
import { journeeEnTranches, trancheDe } from './tranches.js';
import { rituels, cocher, editerRituel, editerTexte } from './vues/rituels.js';
import { eveil, dateRdv, editerPremiere } from './vues/eveil.js';
import * as agd from './vues/agenda.js';
import { voirJusqua, suivre } from './vues/reel.js';
import { avis } from './vues/avis.js';
import { programmer, veiller } from './avis.js';
import { surAgenda, rafraichir } from './agenda.js';
import { reglages, inviter, etatSync, lireLocal } from './vues/reglages.js';
import { bienvenue, installerIci, surInstallable } from './vues/bienvenue.js';

const $ = (q, c = document) => c.querySelector(q);
const racine = document.documentElement;
const VUES = { accueil, rythme, rituels, eveil };
const ui = { vue: 'accueil', graph: {}, neuf: [] };
let dernierHtml = '', dernierCiel = '';

/* --- Jour, soir, veilleuse ------------------------------------------------- */
function ambiance() {
  const x = new Date().getHours(), choix = lireLocal('pf-theme', 'auto');
  const nuit = choix === 'nuit' || (choix === 'auto' && (x >= 21 || x < 7));
  racine.dataset.theme = nuit ? 'nuit' : 'jour';
  racine.dataset.moment = nuit ? 'nuit' : x < 11 ? 'matin' : x < 17 ? 'jour' : 'soir';
  racine.dataset.magie = lireLocal('pf-magie', 'oui');
  $('meta[name=theme-color]').content = nuit ? '#1a0b3b' : '#ff9ed6';
}

/* --- Votre image ------------------------------------------------------------ */
/** Une photo pleine reçoit un cadre et des ailes ; une image détourée se pose telle quelle, comme une fée. */
async function poserPhoto(photo, l) {
  const img = new Image(); img.src = photo; img.alt = 'Votre image';
  let pleine = true;
  try {
    await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 24;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
    const p = x.getImageData(0, 0, 24, 24).data; let vides = 0;
    for (let i = 3; i < p.length; i += 4) if (p[i] < 200) vides++;
    pleine = vides < 12;
  } catch { /* image illisible : le cadre ne gêne pas */ }
  if (store.reglage('photo') !== photo) return; // changée entre-temps
  $('#fee').classList.toggle('scene__fee--cadre', pleine);
  if (pleine) $('#fee').innerHTML = portrait(h(photo), l); else $('#fee').replaceChildren(img);
}

/* --- Rendu ------------------------------------------------------------------ */
function ciel() {
  const e = etape(), dort = !!suivi().dort, photo = store.reglage('photo');
  const cleCiel = JSON.stringify([look(e), dort || racine.dataset.theme === 'nuit', photo?.length, e.nom]);
  $('#prenom').textContent = sonNom(); $('#prenom').classList.toggle('long', sonNom().length > 11);
  $('#age').textContent = ageActuel().texte;
  $('#etape').textContent = e.nom;
  if (cleCiel !== dernierCiel) {
    dernierCiel = cleCiel;
    $('#fee').classList.toggle('scene__fee--photo', !!photo); $('#fee').classList.remove('scene__fee--cadre');
    if (photo) poserPhoto(photo, look(e)); else $('#fee').innerHTML = fee({ ...look(e), dort: dort || racine.dataset.theme === 'nuit' });
  }
}
function etatDuLien() { const b = $('#lien'), m = sync.statut.mode; b.dataset.mode = m; b.setAttribute('aria-label', `Synchro : ${etatSync()}`); }

/* « Elle s'endort » et « Elle est réveillée » sont à la même place : quand l'un remplace l'autre (double toucher,
   ou l'autre parent qui vient de noter), le doigt déjà parti ne doit pas faire l'inverse de ce qu'il voulait. */
let dernierPied, bascule = -Infinity;
const tropTot = (b) => b.matches('.mnt__pied .bouton') && performance.now() - bascule < 900;

function rendre(entree) {
  if (!store.reglage('profil')) return;
  document.body.toggleAttribute('data-passe', ui.vue === 'accueil' && !!ui.jour);
  ambiance(); ciel();
  const z = $('#vue'), html = VUES[ui.vue](ui);
  if (html === dernierHtml && !entree) return;
  dernierHtml = html;
  const actif = document.activeElement?.closest?.('#vue [data-a]')?.dataset.a;
  const defile = $('[data-defile]', z)?.scrollLeft;
  z.innerHTML = html;
  const pied = $('.mnt__pied [data-a]')?.dataset.a;
  if (dernierPied && pied && pied !== dernierPied) bascule = performance.now();
  dernierPied = pied;
  if (entree) { z.classList.remove('entre'); void z.offsetWidth; z.classList.add('entre'); }
  if (actif) $(`#vue [data-a="${CSS.escape(actif)}"]`)?.focus({ preventScroll: true });
  const d = $('[data-defile]', z);
  if (d) { if (defile !== undefined) d.scrollLeft = defile; else { const c = $('[aria-pressed=true]', d); d.scrollLeft = c.offsetLeft - d.clientWidth / 2 + c.offsetWidth / 2; } }
}
function aller(vue, detail) {
  const change = ui.vue !== vue;
  if (vue === 'accueil') ui.jour = null;
  if (vue === 'eveil') { if (change) agd.voir(null); if (detail) ui.partie = detail; if (change) ui.etape = undefined; }
  if (vue === 'rituels') ui.rituel = detail || (change ? undefined : ui.rituel);
  ui.vue = vue;
  document.body.dataset.vue = vue;
  document.querySelectorAll('.barre [data-a^="aller:"]').forEach((b) => (b.dataset.a === `aller:${vue}` ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  rendre(change);
  if (change) scrollTo(0, 0); else scrollTo({ top: 0, behavior: reduit() ? 'auto' : 'smooth' });
}

/* --- Gestes ------------------------------------------------------------------- */
/** La tranche touchée, dans la journée affichée. */
function dansTranche(id, fn) { const j = journeeEnTranches(ui.jour || jourActuel()), l = j.lignes.find((x) => x.id === id); if (l) fn(l, j); }
let cible = null; // le bouton touché
const gestes = {
  aller, noter: (k) => noter(k), menu: () => baguette(journeeEnTranches(jourActuel()), () => gestes.nouvelle()), urgence, inviter: () => inviter(), installer: () => installerIci(), adapter: () => adapter(), reglages: () => reglages(() => { rendre(); }),
  dort: () => endormir(), reveil: () => { const d = suivi().dort; if (d) reveiller(d); }, encore: () => { const d = suivi().fini; if (d) reprendre(d); },
  corriger: (id) => { const e = store.lireFiche(id); if (e) noter(e.k, e); },
  vu: () => { paillettesSur(cible, 10); ui.neuf = []; vuMaintenant(); rendre(); },
  nouvelle: () => nouvelle(ui.jour ? debutJournee(ui.jour, profil().debut) + 6 * 3600000 : 0, montrer),
  tranche: (id) => dansTranche(id, ouvrirTranche), case: (id, k) => dansTranche(id, (l, j) => noterDans(l, j, k)),
  eveil: (id) => { if (id) return dansTranche(id, ouvrirEveil); const l = trancheVive(journeeEnTranches(jourActuel())); if (l) ouvrirEveil(l); },
  jour: (k) => { if (ui.vue !== 'accueil') aller('accueil'); ui.jour = k === jourActuel() ? null : k; rendre(true); },
  graph: (c, k) => { ui.graph[c] = k; rendre(); }, rituel: (k) => { ui.rituel = k; rendre(true); },
  cocher: (q, i) => { const r = cible.getBoundingClientRect(), fini = cocher(q, +i); paillettes(r.left + 26, r.top + r.height / 2, 12, { vitesse: 120 }); if (fini) transformation({ look: look(), titre: { matin: 'Bonjour, petite fée', soir: 'Rituel accompli' }[q], texte: { matin: 'La journée peut commencer.', soir: 'Chut… elle s’endort dans sa poussière d’étoiles.' }[q] }); },
  'editer-rituel': editerRituel, texte: editerTexte, partie: (k) => { ui.partie = k; rendre(true); }, etape: (d) => { ui.etape = +d; rendre(); },
  agenda: () => { agd.montrer('jour'); agd.voir(null); aller('eveil', 'agenda'); rafraichir(); }, 'agd-jour': (k) => { agd.voir(k); rendre(); }, 'agd-plus': () => agd.editer(), 'agd-proposer': () => agd.proposer(), 'agd-relier': () => agd.relier(),
  'agd-moment': (i) => agd.moment(+i), 'agd-mode': (m) => { agd.montrer(m); rendre(); }, 'agd-evo': (k) => { voirJusqua(k); rendre(); }, 'agd-suivre': (i) => { suivre(+i); rendre(); },
  'agd-ouvrir': (k) => { agd.montrer('jour'); agd.voir(k); rendre(true); scrollTo(0, 0); }, 'agd-reel': (k, ...id) => { const j = journeeEnTranches(k), l = j.lignes.find((x) => x.id === id.join(':')); if (l) ouvrirTranche(l, j); },
  avis: () => avis(), evolution: () => { agd.montrer('evo'); aller('eveil', 'agenda'); }, agd: (k, ...id) => agd.detail(k, id.join(':'), { rdv: dateRdv }),
  'rdv-date': dateRdv,
  'rdv-fait': (id) => { const f = store.lireFiche(`rdv-${id}`) || {}; if (!f.fait) paillettesSur(cible, 18); store.poser(`rdv-${id}`, { quand: f.quand, fait: f.fait ? undefined : 1 }); },
  premiere: (id) => editerPremiere(id, (nom) => transformation({ look: look(), titre: h(nom), texte: 'Un souvenir de plus dans ses étoiles.' })),
  medecin: async () => { const t = resumeMedecin(); try { if (navigator.share) await navigator.share({ title: 'Résumé', text: t }); else { await navigator.clipboard.writeText(t); dire('Résumé copié'); } } catch { /* fermé */ } },
  fee: () => transformation({ look: look(), titre: etape().nom, texte: etape().accroche }),
};
/** Va à la tranche qu'on vient de créer, au bon jour, et sort la baguette. */
function montrer(m) {
  const k = journee(m.t, profil().debut);
  if (ui.vue !== 'accueil') aller('accueil');
  ui.jour = k === jourActuel() ? null : k; rendre();
  $(`[data-l="m${m.id}"]`)?.scrollIntoView({ block: 'center', behavior: reduit() ? 'auto' : 'smooth' });
  gestes.tranche(`m${m.id}`);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('#app [data-a]'); if (!b || b.disabled || tropTot(b)) return;
  const [nom, ...args] = b.dataset.a.split(':');
  cible = b;
  gestes[nom]?.(...args);
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
/* Une fois le ciel passé, l'heure et la batterie du téléphone gardent un fond uni derrière elles */
const sousLeCiel = () => document.body.toggleAttribute('data-bas', $('.scene').getBoundingClientRect().bottom < 60);
addEventListener('scroll', sousLeCiel, { passive: true });
/* Poussière de fée sous le doigt */
document.addEventListener('pointerdown', (e) => { if (racine.dataset.theme !== 'nuit' && e.target.closest('button, a')) paillettes(e.clientX, e.clientY, 5, { vitesse: 80, r: 2.6, duree: 0.5 }); }, { passive: true });

/** Après une note : sa tranche brille un instant, la fée se réjouit. */
function briller(f) { const x = ui.vue === 'accueil' && trancheDe(f), li = x && x.j.k === (ui.jour || jourActuel()) && $(`[data-l="${CSS.escape(x.l.id)}"]`); if (li) { li.classList.add('est-neuve'); const r = li.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 100) li.scrollIntoView({ block: 'center', behavior: reduit() ? 'auto' : 'smooth' }); } }
surNote((f, neuf) => { if (neuf) briller(f); if (neuf && !feuilleOuverte()) { const r = $('#fee').getBoundingClientRect(); envol(innerWidth / 2, innerHeight - 60, r.left + r.width / 2, Math.max(60, r.top + r.height / 2)); const x = $('#fee'); x.classList.remove('joie'); void x.offsetWidth; x.classList.add('joie'); } });

/* --- Ce qui vient de l'autre téléphone ------------------------------------------- */
const vuMaintenant = () => { try { localStorage.setItem('pf-vu', Date.now()); } catch { /* */ } };
let premiereSynchro = true;
store.sur(({ local, fiches }) => {
  rendre();
  if (local || sync.statut.mode === 'ok') programmer(local ? 250 : 2000); // la prochaine notification suit la dernière note
  if (local) return;
  const arrive = fiches.find((f) => f.id.startsWith('tel-') && !f.x && f.nom && f.nom !== store.moi() && Date.now() - f.u < 120000);
  if (arrive && !feuilleOuverte()) dire(`${arrive.nom} a rejoint le carnet`);
  const autres = fiches.filter((f) => f.id.startsWith('e-') && !f.x && f.par && f.par !== store.moi() && TYPES[f.k]);
  if (!autres.length) return;
  const vu = +(localStorage.getItem('pf-vu') || 0);
  if (premiereSynchro || document.hidden) { if (vu) { ui.neuf.push(...autres.filter((f) => Date.now() - f.t < 36 * 3600000 && !ui.neuf.some((n) => n.id === f.id))); rendre(); } return; }
  if (autres.length > 5) return;
  const f = autres[autres.length - 1], d = TYPES[f.k].dire(f);
  dire(`${f.par} : ${TYPES[f.k].nom.toLowerCase()}${d ? `, ${d}` : ''}`);
  envol(-20, innerHeight * 0.4, innerWidth / 2, innerHeight - 130, ['#8ee6f5', '#ffffff', '#c9a4ff']);
});
sync.surStatut((x) => { etatDuLien(); if (x.mode === 'ok') veiller(); if (x.mode === 'ok') setTimeout(() => { premiereSynchro = false; if (!ui.neuf.length) vuMaintenant(); }, 0); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!ui.neuf.length) vuMaintenant(); } else { premiereSynchro = true; rendre(); rafraichir(); } });

/* --- Nouvelle étape : la grande transformation, une fois par téléphone -------------- */
function fete() {
  const e = etape(), a = ageActuel();
  const avant = localStorage.getItem('pf-etape'), moisFete = localStorage.getItem('pf-mois');
  localStorage.setItem('pf-etape', e.de); localStorage.setItem('pf-mois', a.mois);
  if (avant !== null && +avant < e.de && ETAPES.some((x) => x.de === +avant)) return transformation({ look: look(e), titre: e.nom, texte: `${a.mois} mois : ses ailes ont grandi.` });
  if (moisFete !== null && +moisFete < a.mois) return transformation({ look: look(e), titre: `${a.mois} mois aujourd’hui`, texte: `Joyeux mois-anniversaire, ${h(sonNom())}.` });
}

function ouvrir(premiere) {
  $('#app').hidden = false; aller('accueil');
  if (premiere) { fete(); transformation({ look: look(), titre: etape().nom, texte: `${ageActuel().texte}. Bienvenue dans son carnet.` }); } else fete();
}

async function demarrer() {
  ambiance();
  preparer($('#magie'));
  await store.ouvrirCarnet();
  surInstallable(() => rendre());
  navigator.storage?.persist?.().catch(() => {}); // demande au téléphone de ne pas faire le ménage ici
  await sync.demarrer();
  etatDuLien();
  const invite = sync.lireCode(location.hash);
  if (!store.reglage('profil') || !store.moi() || (invite && sync.codeActuel() !== invite)) bienvenue($('#bienvenue'), () => ouvrir(true));
  else { if (invite) history.replaceState(null, '', location.pathname); ouvrir(); }
  surAgenda(() => rendre()); rafraichir();
  if (!sync.estConnecte()) veiller();
  navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.avis === 'essai') dire('Notification bien reçue'); });
  setInterval(() => { if (document.hidden) return; rafraichir(); if (!feuilleOuverte()) rendre(); }, 15000);
  let jour = cle(new Date());
  setInterval(() => { const j = cle(new Date()); if (j !== jour && store.reglage('profil') && joursEntre(jour, j) > 0) { jour = j; fete(); } }, 60000);
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
demarrer();
export { profil };
