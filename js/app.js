/* ==========================================================================
   Petite Fée : démarrage, navigation, ciel, et réaction à ce qui change.
   ========================================================================== */
import * as store from './store.js';
import * as sync from './sync.js';
import { cle, joursEntre, journee, debutJournee } from './age.js';
import { fee } from './fees.js';
import { h, sonNom, ageActuel, etape, look, profil, suivi, jourActuel, TYPES } from './commun.js';
import { ETAPES } from './contenu.js';
import { preparer, paillettes, paillettesSur, envol, transformation, reduit } from './magie.js';
import { noter, menu, urgence, endormir, reveiller, dire, surNote, feuilleOuverte } from './feuilles.js';
import { accueil, resumeMedecin } from './vues/accueil.js';
import { semaine } from './vues/semaine.js';
import { adapter, nommer, nouvelle } from './vues/journee.js';
import { rituels, cocher, editerRituel, editerTexte } from './vues/rituels.js';
import { grandir, dateRdv, editerPremiere } from './vues/grandir.js';
import { reglages, inviter, etatSync, lireLocal } from './vues/reglages.js';
import { bienvenue, installerIci, surInstallable } from './vues/bienvenue.js';

const $ = (q, c = document) => c.querySelector(q);
const racine = document.documentElement;
const VUES = { accueil, semaine, rituels, grandir };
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

/* --- Rendu ------------------------------------------------------------------ */
function ciel() {
  const e = etape(), dort = !!suivi().dort, photo = store.reglage('photo');
  const cleCiel = JSON.stringify([look(e), dort || racine.dataset.theme === 'nuit', photo?.length, e.nom]);
  $('#prenom').textContent = sonNom(); $('#prenom').classList.toggle('long', sonNom().length > 11);
  $('#age').textContent = ageActuel().texte;
  $('#etape').textContent = e.nom;
  if (cleCiel !== dernierCiel) {
    dernierCiel = cleCiel;
    $('#fee').innerHTML = photo ? `<img src="${h(photo)}" alt="Votre image">` : fee({ ...look(e), dort: dort || racine.dataset.theme === 'nuit' });
    $('#fee').classList.toggle('scene__fee--photo', !!photo);
  }
}
function etatDuLien() { const b = $('#lien'), m = sync.statut.mode; b.dataset.mode = m; b.setAttribute('aria-label', `Synchro : ${etatSync()}`); }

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
  if (entree) { z.classList.remove('entre'); void z.offsetWidth; z.classList.add('entre'); }
  if (actif) $(`#vue [data-a="${CSS.escape(actif)}"]`)?.focus({ preventScroll: true });
  const d = $('[data-defile]', z);
  if (d) { if (defile !== undefined) d.scrollLeft = defile; else { const c = $('[aria-pressed=true]', d); d.scrollLeft = c.offsetLeft - d.clientWidth / 2 + c.offsetWidth / 2; } }
}
function aller(vue, detail) {
  const change = ui.vue !== vue;
  if (vue === 'accueil') { ui.jour = null; ui.tranche = null; }
  if (vue === 'grandir') { if (detail) ui.partie = detail; if (change) ui.etape = undefined; }
  if (vue === 'rituels') ui.rituel = detail || (change ? undefined : ui.rituel);
  ui.vue = vue;
  document.body.dataset.vue = vue;
  document.querySelectorAll('.barre [data-a^="aller:"]').forEach((b) => (b.dataset.a === `aller:${vue}` ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  rendre(change);
  if (change) scrollTo(0, 0); else scrollTo({ top: 0, behavior: reduit() ? 'auto' : 'smooth' });
}

/* --- Gestes ------------------------------------------------------------------- */
let cible = null; // le bouton touché
const gestes = {
  aller, noter: (k) => noter(k), menu: () => menu(() => gestes.nouvelle()), urgence, inviter: () => inviter(), installer: () => installerIci(), adapter: () => adapter(), reglages: () => reglages(() => { rendre(); }),
  dort: () => endormir(), reveil: () => { const d = suivi().dort; if (d) reveiller(d); },
  corriger: (id) => { const e = store.lireFiche(id); if (e) noter(e.k, e); },
  vu: () => { paillettesSur(cible, 10); ui.neuf = []; vuMaintenant(); rendre(); },
  nouvelle: () => nouvelle(ui.jour ? debutJournee(ui.jour, profil().debut) + 6 * 3600000 : 0, montrer), nommer: (pour, id, plus) => nommer(pour, id, !!plus),
  ajouter: (k, t, fin) => noter(k, null, +t, fin ? +fin : undefined),
  tranche: (id) => { ui.tranche = ui.tranche === id ? null : id; rendre(); },
  jour: (k) => { if (ui.vue !== 'accueil') aller('accueil'); ui.jour = k === jourActuel() ? null : k; ui.tranche = null; rendre(true); },
  graph: (c, k) => { ui.graph[c] = k; rendre(); }, rituel: (k) => { ui.rituel = k; rendre(true); },
  cocher: (q, i) => { const r = cible.getBoundingClientRect(), fini = cocher(q, +i); paillettes(r.left + 26, r.top + r.height / 2, 12, { vitesse: 120 }); if (fini) transformation({ look: look(), titre: { matin: 'Bonjour, petite fée', soir: 'Rituel accompli', nuit: 'Douce nuit' }[q], texte: { matin: 'La journée peut commencer.', soir: 'Chut… elle s’endort dans sa poussière d’étoiles.', nuit: 'Vous pouvez aller dormir aussi.' }[q] }); },
  'editer-rituel': editerRituel, texte: editerTexte, partie: (k) => { ui.partie = k; rendre(true); }, etape: (d) => { ui.etape = +d; rendre(); },
  'rdv-date': dateRdv,
  'rdv-fait': (id) => { const f = store.lireFiche(`rdv-${id}`) || {}; if (!f.fait) paillettesSur(cible, 18); store.poser(`rdv-${id}`, { quand: f.quand, fait: f.fait ? undefined : 1 }); },
  premiere: (id) => editerPremiere(id, (nom) => transformation({ look: look(), titre: h(nom), texte: 'Un souvenir de plus dans ses étoiles.' })),
  medecin: async () => { const t = resumeMedecin(); try { if (navigator.share) await navigator.share({ title: 'Résumé', text: t }); else { await navigator.clipboard.writeText(t); dire('Résumé copié'); } } catch { /* fermé */ } },
  fee: () => transformation({ look: look(), titre: etape().nom, texte: etape().accroche }),
};
/** Ouvre une tranche qu'on vient de créer, au bon jour. */
function montrer(m) {
  const k = journee(m.t, profil().debut);
  if (ui.vue !== 'accueil') aller('accueil');
  ui.jour = k === jourActuel() ? null : k; ui.tranche = `m${m.id}`; rendre();
  $(`[data-a="tranche:${ui.tranche}"]`)?.closest('li').scrollIntoView({ block: 'center', behavior: reduit() ? 'auto' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('#app [data-a]'); if (!b || b.disabled) return;
  const [nom, ...args] = b.dataset.a.split(':');
  cible = b;
  gestes[nom]?.(...args);
});
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
/* Poussière de fée sous le doigt */
document.addEventListener('pointerdown', (e) => { if (racine.dataset.theme !== 'nuit' && e.target.closest('button, a')) paillettes(e.clientX, e.clientY, 5, { vitesse: 80, r: 2.6, duree: 0.5 }); }, { passive: true });

surNote((f, neuf) => { if (neuf && !feuilleOuverte()) { const r = $('#fee').getBoundingClientRect(); envol(innerWidth / 2, innerHeight - 60, r.left + r.width / 2, Math.max(60, r.top + r.height / 2)); const x = $('#fee'); x.classList.remove('joie'); void x.offsetWidth; x.classList.add('joie'); } });

/* --- Ce qui vient de l'autre téléphone ------------------------------------------- */
const vuMaintenant = () => { try { localStorage.setItem('pf-vu', Date.now()); } catch { /* */ } };
let premiereSynchro = true;
store.sur(({ local, fiches }) => {
  rendre();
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
sync.surStatut((x) => { etatDuLien(); if (x.mode === 'ok') setTimeout(() => { premiereSynchro = false; if (!ui.neuf.length) vuMaintenant(); }, 0); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!ui.neuf.length) vuMaintenant(); } else { premiereSynchro = true; rendre(); } });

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
  setInterval(() => { if (!document.hidden && !feuilleOuverte()) rendre(); }, 15000);
  let jour = cle(new Date());
  setInterval(() => { const j = cle(new Date()); if (j !== jour && store.reglage('profil') && joursEntre(jour, j) > 0) { jour = j; fete(); } }, 60000);
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
demarrer();
export { profil };
