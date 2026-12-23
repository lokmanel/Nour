/* Calculs de dates : âge, étape, « journées » de 7 h à 7 h. */
export const MIN = 60000;
export const HEURE = 3600000;

export const deux = (n) => String(n).padStart(2, '0');
export const cle = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const deCle = (k, h = 12) => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j, h); };
export const decaleCle = (k, n) => { const d = deCle(k); d.setDate(d.getDate() + n); return cle(d); };

/** Ajoute des mois en restant dans le mois visé (31 août + 6 mois = 28 févr.). */
export function ajoutMois(k, n) {
  const d = deCle(k);
  const jour = d.getDate();
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1, 12);
  r.setDate(Math.min(jour, new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()));
  return cle(r);
}

export const joursEntre = (a, b) => Math.round((deCle(b) - deCle(a)) / 86400000);

export function age(naissance, maintenant = new Date()) {
  const auj = cle(maintenant);
  const jours = joursEntre(naissance, auj);
  let mois = 0;
  while (ajoutMois(naissance, mois + 1) <= auj) mois++;
  if (jours < 0) return { jours, mois: 0, texte: 'bientôt parmi nous' };
  const reste = joursEntre(ajoutMois(naissance, mois), auj);
  const pl = (n, m, s = 's') => `${n} ${m}${n > 1 && s ? s : ''}`;
  let texte;
  if (jours < 14) texte = pl(jours, 'jour');
  else if (mois < 2) {
    const s = Math.floor(jours / 7), r = jours % 7;
    texte = pl(s, 'semaine') + (r ? ` et ${pl(r, 'jour')}` : '');
  } else if (mois < 24) texte = `${mois} mois` + (reste ? ` et ${pl(reste, 'jour')}` : '');
  else texte = pl(Math.floor(mois / 12), 'an') + (mois % 12 ? ` et ${mois % 12} mois` : '');
  return { jours, mois, reste, texte };
}

/** La « journée » d'un instant : par défaut elle commence à 7 h, comme sur la fiche papier. */
export function journee(ts, debut = 7) {
  const d = new Date(ts);
  if (d.getHours() < debut) d.setDate(d.getDate() - 1);
  return cle(d);
}
export const debutJournee = (k, debut = 7) => { const d = deCle(k, debut); d.setMinutes(0, 0, 0); return +d; };
export const finJournee = (k, debut = 7) => debutJournee(decaleCle(k, 1), debut);

export const hm = (ts) => { const d = new Date(ts); return `${d.getHours()}\u00a0h\u00a0${deux(d.getMinutes())}`; }; // espaces insécables : une heure ne se coupe pas
export function duree(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 60) return `${m}\u00a0min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}\u00a0h\u00a0${deux(r)}` : `${h}\u00a0h`;
}
export const dateLongue = (k) => deCle(k).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export const dateCourte = (k) => deCle(k).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
