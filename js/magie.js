/* ==========================================================================
   La magie : paillettes (canvas), envolées de pixies et grande transformation.
   Tout s'arrête quand rien ne bouge, et tout se tait si le téléphone demande
   de réduire les animations.
   ========================================================================== */
import { fee, etoile } from './fees.js';

const calme = matchMedia('(prefers-reduced-motion: reduce)');
export const reduit = () => calme.matches || document.documentElement.dataset.magie === 'non';
const nuit = () => document.documentElement.dataset.theme === 'nuit';

let toile, ctx, l = 0, h = 0, dpr = 1, raf = 0, dernier = 0;
const grains = [];
const COULEURS = ['#ff4fb0', '#ffd23f', '#ffffff', '#c9a4ff', '#8ee6f5'];

function taille() { dpr = Math.min(2, devicePixelRatio || 1); l = innerWidth; h = innerHeight; toile.width = l * dpr; toile.height = h * dpr; }
export function preparer(canvas) { toile = canvas; ctx = canvas.getContext('2d'); taille(); addEventListener('resize', taille); }

function dessine(g) {
  const a = Math.min(1, g.vie / (g.duree * 0.4));
  const t = g.r * (0.6 + 0.4 * Math.sin(g.vie * 14 + g.phase));
  ctx.globalAlpha = a; ctx.fillStyle = g.c;
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.rot);
  ctx.beginPath();
  if (g.forme === 0) { // étincelle à quatre branches
    for (let i = 0; i < 4; i++) { const an = (i * Math.PI) / 2; ctx.lineTo(Math.cos(an) * t * 2, Math.sin(an) * t * 2); ctx.lineTo(Math.cos(an + Math.PI / 4) * t * 0.5, Math.sin(an + Math.PI / 4) * t * 0.5); }
  } else if (g.forme === 1) ctx.arc(0, 0, t * 0.7, 0, 7);
  else { const k = t * 0.16; ctx.moveTo(0, 6 * k); ctx.bezierCurveTo(-12 * k, -2 * k, -6 * k, -11 * k, 0, -5 * k); ctx.bezierCurveTo(6 * k, -11 * k, 12 * k, -2 * k, 0, 6 * k); }
  ctx.fill(); ctx.restore();
}
function image(now) {
  const dt = Math.min(0.033, (now - dernier) / 1000); dernier = now;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, l, h);
  for (let i = grains.length - 1; i >= 0; i--) {
    const g = grains[i];
    g.vie -= dt; if (g.vie <= 0) { grains.splice(i, 1); continue; }
    g.vy += g.poids * dt; g.vx *= 1 - 1.6 * dt; g.vy *= 1 - 1.1 * dt;
    g.x += g.vx * dt; g.y += g.vy * dt; g.rot += g.vr * dt;
    dessine(g);
  }
  if (grains.length) raf = requestAnimationFrame(image); else { raf = 0; ctx.clearRect(0, 0, l, h); }
}
function lancer(x, y, o = {}) {
  const an = o.angle ?? Math.random() * 6.283, v = (o.vitesse || 160) * (0.3 + Math.random());
  const duree = (o.duree || 0.9) * (0.6 + Math.random() * 0.7);
  grains.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - (o.elan || 0), poids: o.poids ?? 220, r: (o.r || 4) * (0.5 + Math.random()), c: (o.couleurs || COULEURS)[(Math.random() * (o.couleurs || COULEURS).length) | 0], forme: Math.random() < 0.6 ? 0 : Math.random() < 0.6 ? 1 : 2, rot: Math.random() * 3, vr: (Math.random() - 0.5) * 5, phase: Math.random() * 6, vie: duree, duree });
  if (!raf) { dernier = performance.now(); raf = requestAnimationFrame(image); }
}

/** Gerbe de paillettes. La nuit : trois étincelles, pas plus. */
export function paillettes(x, y, n = 22, o = {}) {
  if (reduit() || !toile) return;
  const nb = nuit() ? Math.min(4, n) : n;
  for (let i = 0; i < nb; i++) lancer(x, y, { elan: 60, ...o });
}
export const paillettesSur = (el, n, o) => { const r = el.getBoundingClientRect(); paillettes(r.left + r.width / 2, r.top + r.height / 2, n, o); };

/** Une traînée de fée d'un point à un autre, en arc. */
export function envol(x1, y1, x2, y2, couleurs) {
  if (reduit() || !toile || nuit()) return Promise.resolve();
  return new Promise((ok) => {
    const t0 = performance.now(), D = 620, cx = (x1 + x2) / 2 + (x2 > x1 ? -60 : 60), cy = Math.min(y1, y2) - 90;
    (function pas(now) {
      const k = Math.min(1, (now - t0) / D), e = 1 - (1 - k) ** 3, i = 1 - e;
      const x = i * i * x1 + 2 * i * e * cx + e * e * x2, y = i * i * y1 + 2 * i * e * cy + e * e * y2;
      for (let n = 0; n < 3; n++) lancer(x, y, { vitesse: 40, duree: 0.7, r: 3.4, poids: 60, couleurs });
      if (k < 1) requestAnimationFrame(pas); else { paillettes(x2, y2, 10, { couleurs, vitesse: 90 }); ok(); }
    })(t0);
  });
}

/* --- La transformation ------------------------------------------------------ */
const RUBANS = [
  'M-40 560C120 520 330 520 300 440C270 370 90 420 80 350C70 280 300 300 310 230C318 170 140 190 130 130C122 80 240 60 420 20',
  'M430 600C300 560 60 560 80 470C98 400 310 440 312 360C314 290 100 330 90 260C82 200 260 220 262 160C264 100 120 90 -30 60',
];
let enScene = false;
/**
 * Plein écran : silhouette de lumière, rubans qui s'enroulent, ailes qui s'ouvrent.
 * Un toucher suffit pour passer.
 */
export function transformation({ look, titre, texte }) {
  if (enScene) return Promise.resolve();
  enScene = true;
  const d = document.createElement('div');
  d.className = `transfo${reduit() || nuit() ? ' transfo--douce' : ''}`;
  d.setAttribute('role', 'status');
  const rayons = Array.from({ length: 14 }, (_, i) => `<path d="M200 300L${(200 + 620 * Math.cos((i * Math.PI) / 7)).toFixed(0)} ${(300 + 620 * Math.sin((i * Math.PI) / 7)).toFixed(0)}L${(200 + 620 * Math.cos((i * Math.PI) / 7 + 0.2)).toFixed(0)} ${(300 + 620 * Math.sin((i * Math.PI) / 7 + 0.2)).toFixed(0)}Z"/>`).join('');
  d.innerHTML = `
    <svg class="transfo__rayons" viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="#fff" opacity=".22">${rayons}</g></svg>
    <svg class="transfo__rubans" viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="rub1" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff4fb0"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="rub2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8ee6f5"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#c9a4ff"/></linearGradient></defs>
      ${RUBANS.map((r, i) => `<path class="ruban ruban--${i}" d="${r}" pathLength="1" fill="none" stroke="url(#rub${i + 1})" stroke-width="16" stroke-linecap="round"/>`).join('')}
    </svg>
    <div class="transfo__fee">${fee(look)}</div>
    <div class="transfo__flash"></div>
    <div class="transfo__mots"><p class="transfo__titre">${titre}</p>${texte ? `<p class="transfo__texte">${texte}</p>` : ''}</div>`;
  document.body.append(d);
  const milieu = () => [innerWidth / 2, innerHeight * 0.44];
  const temps = [];
  if (!d.classList.contains('transfo--douce')) {
    for (let i = 0; i < 9; i++) temps.push(setTimeout(() => { const [x, y] = milieu(), an = i * 0.9; paillettes(x + Math.cos(an) * 110, y + Math.sin(an) * 150, 9, { vitesse: 110 }); }, 150 + i * 130));
    temps.push(setTimeout(() => { const [x, y] = milieu(); paillettes(x, y, 90, { vitesse: 420, duree: 1.5, r: 6 }); }, 1420));
  }
  return new Promise((ok) => {
    let fini = false;
    const fin = () => { if (fini) return; fini = true; temps.forEach(clearTimeout); d.classList.add('transfo--sort'); setTimeout(() => { d.remove(); enScene = false; ok(); }, 320); };
    setTimeout(() => d.addEventListener('pointerdown', fin), 400);
    setTimeout(fin, d.classList.contains('transfo--douce') ? 2200 : 4200);
  });
}
export { etoile };
