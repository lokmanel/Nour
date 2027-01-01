/* ==========================================================================
   Lire un agenda au format iCal (Google Agenda, Calendrier d'Apple, Outlook).
   Sans dépendance et sans navigateur : le robot (outils/agenda.mjs) s'en sert aussi.

   Une heure « au mur » est gardée comme un instant UTC (7 h à Paris = 7 h UTC) : les répétitions
   se comptent ainsi en jours entiers, et le changement d'heure n'est appliqué qu'à la fin.
   ========================================================================== */
const JOUR = 86400000;
const JOURS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/* --- Fuseaux ------------------------------------------------------------------ */
const formats = new Map();
function format(tz) {
  if (!formats.has(tz)) {
    let f = null;
    try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch { /* nom de fuseau inconnu */ }
    formats.set(tz, f);
  }
  return formats.get(tz);
}
export function auMur(t, tz) { const p = {}; for (const { type, value } of format(tz).formatToParts(t)) p[type] = +value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); }
export function instant(mur, tz) { let t = mur - (auMur(mur, tz) - mur); t = mur - (auMur(t, tz) - t); return t; }

/* --- Lignes et propriétés --------------------------------------------------------- */
const clair = (s) => s.replace(/\\([nN,;\\])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c));
function propriete(ligne) {
  let i = 0, guil = false;
  for (; i < ligne.length; i++) { if (ligne[i] === '"') guil = !guil; else if (ligne[i] === ':' && !guil) break; }
  const [nom, ...ps] = ligne.slice(0, i).match(/(?:[^;"]|"[^"]*")+/g) || [''];
  return { nom: nom.toUpperCase(), val: ligne.slice(i + 1), p: Object.fromEntries(ps.map((x) => { const k = x.indexOf('='); return [x.slice(0, k).toUpperCase(), x.slice(k + 1).replace(/"/g, '')]; })) };
}
/** Une date iCal : { mur, tz } ou { mur, entier } pour une journée entière. */
function date(val, p, defaut) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(val.trim()); if (!m) return null;
  const mur = Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  if (!m[4]) return { mur, entier: true };
  return { mur, tz: m[7] ? 'UTC' : p.TZID && format(p.TZID) ? p.TZID : defaut };
}
const enMs = (d, mur = d.mur) => (d.entier ? mur : instant(mur, d.tz));
function dureeIcal(s) { const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(s); return m ? (m[1] === '-' ? -1 : 1) * (((+m[2] || 0) * 7 + (+m[3] || 0)) * JOUR + (+m[4] || 0) * 3600000 + (+m[5] || 0) * 60000 + (+m[6] || 0) * 1000) : 0; }

/* --- Répétitions ------------------------------------------------------------------ */
const joursDuMois = (a, m) => new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
function duMois(a, m, r, depart) {
  const n = joursDuMois(a, m), heure = depart % JOUR, t = (j) => Date.UTC(a, m, j) + heure;
  let l = [];
  if (r.BYMONTHDAY) l = r.BYMONTHDAY.map((x) => (x < 0 ? n + 1 + x : x)).filter((x) => x >= 1 && x <= n);
  if (r.BYDAY) {
    const c = [];
    for (const { rang, jour } of r.BYDAY) {
      const tous = []; for (let j = 1; j <= n; j++) if (new Date(Date.UTC(a, m, j)).getUTCDay() === jour) tous.push(j);
      if (!rang) c.push(...tous); else { const x = rang > 0 ? tous[rang - 1] : tous[tous.length + rang]; if (x) c.push(x); }
    }
    l = r.BYMONTHDAY ? l.filter((j) => c.includes(j)) : c;
  }
  if (!r.BYMONTHDAY && !r.BYDAY) { const j = new Date(depart).getUTCDate(); if (j <= n) l = [j]; }
  return [...new Set(l)].sort((x, y) => x - y).map(t);
}
/** Les heures au mur d'une répétition, dans l'ordre, jusqu'à `limite`. */
function* repetitions(depart, regle, limite) {
  const r = Object.fromEntries(regle.split(';').map((x) => x.split('=')).filter(([k, v]) => k && v).map(([k, v]) => [k.toUpperCase(), v]));
  const nombres = (x) => x?.split(',').map(Number), pas = Math.max(1, +r.INTERVAL || 1);
  r.BYDAY = r.BYDAY?.split(',').map((x) => ({ rang: parseInt(x, 10) || 0, jour: JOURS.indexOf(x.slice(-2).toUpperCase()) })).filter((x) => x.jour >= 0);
  r.BYMONTHDAY = nombres(r.BYMONTHDAY); r.BYMONTH = nombres(r.BYMONTH); r.BYSETPOS = nombres(r.BYSETPOS);
  const d = new Date(depart), heure = depart % JOUR, A = d.getUTCFullYear(), M = d.getUTCMonth();
  const choisir = (l) => (r.BYSETPOS ? r.BYSETPOS.map((n) => l[n > 0 ? n - 1 : l.length + n]).filter((x) => x !== undefined).sort((x, y) => x - y) : l);
  let n = 0; const max = +r.COUNT || Infinity;
  for (let i = 0; i < 40000; i++) {
    let l, base;
    if (r.FREQ === 'DAILY') {
      base = depart + i * pas * JOUR; const x = new Date(base);
      l = (!r.BYDAY || r.BYDAY.some((b) => b.jour === x.getUTCDay())) && (!r.BYMONTH || r.BYMONTH.includes(x.getUTCMonth() + 1)) && (!r.BYMONTHDAY || r.BYMONTHDAY.includes(x.getUTCDate())) ? [base] : [];
    } else if (r.FREQ === 'WEEKLY') {
      const debut = JOURS.indexOf(r.WKST || 'MO'), rang = (j) => (j - debut + 7) % 7;
      base = depart - rang(d.getUTCDay()) * JOUR + i * pas * 7 * JOUR;
      l = (r.BYDAY || [{ jour: d.getUTCDay() }]).map((b) => base + rang(b.jour) * JOUR).sort((x, y) => x - y);
      if (r.BYMONTH) l = l.filter((x) => r.BYMONTH.includes(new Date(x).getUTCMonth() + 1));
      l = choisir(l);
    } else if (r.FREQ === 'MONTHLY') {
      const m = M + i * pas, a = A + Math.floor(m / 12); base = Date.UTC(a, m % 12, 1) + heure;
      l = r.BYMONTH && !r.BYMONTH.includes((m % 12) + 1) ? [] : choisir(duMois(a, m % 12, r, depart));
    } else if (r.FREQ === 'YEARLY') {
      const a = A + i * pas; base = Date.UTC(a, 0, 1) + heure;
      l = choisir((r.BYMONTH || [M + 1]).slice().sort((x, y) => x - y).flatMap((m) => duMois(a, m - 1, r, depart)));
    } else { yield depart; return; }
    if (base > limite + 7 * JOUR) return;
    for (const x of l) { if (x < depart) continue; if (++n > max || x > limite) return; yield x; }
  }
}

/* --- Tout l'agenda, entre deux instants ---------------------------------------------- */
/** Rend [{ uid, t, fin, titre, lieu, mot }], ou `le` et `au` (exclu) à la place de t et fin pour une journée entière. */
export function lireAgenda(texte, de, a, tz = 'Europe/Paris') {
  if (!/BEGIN:VCALENDAR/i.test(texte)) throw new Error('format');
  const lignes = texte.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), bruts = [];
  let c = null, dedans = 0;
  for (const ligne of lignes) {
    if (/^BEGIN:VEVENT/i.test(ligne)) { c = { ex: [], plus: [] }; dedans = 0; continue; }
    if (!c) continue;
    if (/^END:VEVENT/i.test(ligne)) { if (c.d) bruts.push(c); c = null; continue; }
    if (/^BEGIN:/i.test(ligne)) { dedans++; continue; } if (/^END:/i.test(ligne)) { dedans--; continue; }
    if (dedans) continue; // une alarme a aussi une description
    const { nom, val, p } = propriete(ligne);
    if (nom === 'DTSTART') c.d = date(val, p, tz); else if (nom === 'DTEND') c.f = date(val, p, tz); else if (nom === 'DURATION') c.duree = dureeIcal(val);
    else if (nom === 'UID') c.uid = val; else if (nom === 'SUMMARY') c.titre = clair(val); else if (nom === 'LOCATION') c.lieu = clair(val); else if (nom === 'DESCRIPTION') c.mot = clair(val);
    else if (nom === 'RRULE') c.regle = val; else if (nom === 'STATUS') c.annule = /CANCELLED/i.test(val); else if (nom === 'RECURRENCE-ID') c.rid = date(val, p, tz);
    else if (nom === 'EXDATE') c.ex.push(...val.split(',').map((v) => date(v, p, tz)).filter(Boolean)); else if (nom === 'RDATE') c.plus.push(...val.split(',').map((v) => date(v.split('/')[0], p, tz)).filter(Boolean));
  }
  const changes = new Map(); // les fois déplacées ou annulées à l'unité
  for (const e of bruts) if (e.rid) { if (!changes.has(e.uid)) changes.set(e.uid, new Set()); changes.get(e.uid).add(enMs(e.rid)); }
  const r = [], texteCourt = (s, n) => (s || '').trim().slice(0, n);
  const sortir = (e, mur) => {
    const long = e.f ? (e.d.entier ? e.f.mur - e.d.mur : enMs(e.f) - enMs(e.d)) : e.duree ?? (e.d.entier ? JOUR : 0);
    const o = { uid: e.uid || '', titre: texteCourt(e.titre, 120) || 'Occupé', lieu: texteCourt(e.lieu, 200), mot: texteCourt(e.mot, 600) };
    if (e.d.entier) {
      const fin = mur + Math.max(JOUR, long), jour = (x) => new Date(x).toISOString().slice(0, 10);
      if (instant(fin, tz) > de && instant(mur, tz) < a) r.push({ ...o, le: jour(mur), au: jour(fin) });
    } else { const t = enMs(e.d, mur), fin = t + Math.max(0, long); if ((fin > de || t >= de) && t < a) r.push({ ...o, t, fin }); }
  };
  for (const e of bruts) {
    if (e.annule) continue;
    if (e.rid) { sortir(e, e.d.mur); continue; }
    const sauf = new Set([...e.ex.map((x) => enMs(x)), ...(changes.get(e.uid) || [])]), vus = new Set();
    const passer = (mur) => { const t = enMs(e.d, mur); if (sauf.has(t) || vus.has(t) || (e.ex.some((x) => x.entier && !e.d.entier && x.mur === Math.floor(mur / JOUR) * JOUR))) return; vus.add(t); sortir(e, mur); };
    if (e.regle) {
      const u = /(?:^|;)UNTIL=([^;]+)/i.exec(e.regle), jusqua = u && date(u[1], {}, tz);
      const borne = jusqua ? (jusqua.entier ? jusqua.mur + JOUR - 1 : e.d.entier ? jusqua.mur : auMur(enMs(jusqua), e.d.tz)) : Infinity;
      for (const mur of repetitions(e.d.mur, e.regle, Math.min(borne, a + 2 * JOUR))) passer(mur);
    } else passer(e.d.mur);
    for (const x of e.plus) passer(e.d.entier || x.entier ? x.mur : auMur(enMs(x), e.d.tz));
  }
  return r.sort((x, y) => (x.t ?? Date.parse(x.le)) - (y.t ?? Date.parse(y.le)) || (x.uid < y.uid ? -1 : 1));
}
