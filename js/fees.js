/* ==========================================================================
   Les fées : personnages originaux, dessinés à la main en SVG, dans l'esprit
   des fées glam des années 2000 (grandes chevelures, bottes, ailes irisées).
   Une seule marionnette ; coiffures, ailes et couleurs s'échangent.
   Les morceaux animés portent des classes (.f-aile, .f-cheveux, .f-bras...),
   le mouvement est dans css/fees.css.
   ========================================================================== */

const TRAIT = '#3d1466';
let serie = 0;

export const PEAUX = {
  porcelaine: ['#ffeadf', '#ffcdbf'],
  peche: ['#ffdcc2', '#f9b899'],
  miel: ['#f3c59c', '#dd9d71'],
  caramel: ['#d59a6e', '#b3734b'],
  cacao: ['#955f40', '#75452b'],
};

export const CHEVEUX = {
  blond: ['#fff0a0', '#f7b733'],
  chatain: ['#b8764a', '#7a4126'],
  brun: ['#7a4636', '#3a1d1a'],
  noir: ['#5b4380', '#251741'],
  roux: ['#ffb066', '#e0602a'],
  rose: ['#ffb8e4', '#ff3fa8'],
  lilas: ['#e0c8ff', '#8f55ea'],
  lagon: ['#b6f6fa', '#1fabd2'],
};

export const COIFFURES = {
  longs: 'Longs au vent',
  couettes: 'Couettes',
  chignons: 'Macarons',
  queue: 'Queue haute',
  boucles: 'Bouclés',
};

/* --- Ailes --------------------------------------------------------------- */
/* Dessinées côté gauche (attache 118,160) puis reflétées et agrandies. */
const AILES = {
  bourgeon: {
    haut: 'M118 158C92 152 52 132 40 98C34 74 62 64 82 80C104 100 115 132 118 158Z',
    bas: 'M118 162C96 160 66 170 58 194C54 212 76 220 92 206C106 192 116 176 118 162Z',
    dedans: ['M111 146C92 138 62 120 54 98C52 84 68 80 80 90C96 104 107 128 111 146Z', 'M109 169C94 171 74 180 70 195C69 206 80 207 89 199C99 189 106 178 109 169Z'],
    perles: [[52, 90, 3.4], [62, 110, 2.4], [70, 202, 3]],
  },
  petale: {
    haut: 'M118 158C84 154 26 124 10 74C2 44 34 34 60 54C92 80 113 124 118 158Z',
    bas: 'M118 162C88 160 44 176 34 212C30 236 62 238 82 220C104 200 115 178 118 162Z',
    dedans: ['M111 146C84 136 42 108 28 74C24 56 44 52 60 66C86 90 104 122 111 146Z', 'M108 171C88 173 58 188 50 212C49 225 66 224 80 211C96 196 105 183 108 171Z'],
    perles: [[26, 62, 4], [44, 88, 3], [48, 216, 3.6], [62, 196, 2.4]],
  },
  papillon: {
    haut: 'M118 158C96 160 60 158 42 142C28 144 14 132 18 118C4 108 0 86 14 76C6 54 24 34 46 40C60 24 84 36 92 58C105 86 116 124 118 158Z',
    bas: 'M118 162C98 162 60 166 46 184C32 188 28 204 38 212C36 230 56 240 68 228C84 228 98 208 106 192C113 180 117 170 118 162Z',
    dedans: ['M110 146C88 142 58 134 46 116C32 104 32 82 44 72C54 56 74 58 81 76C93 100 104 122 110 146Z', 'M108 172C90 172 66 180 58 194C52 206 60 216 70 212C86 208 100 190 108 172Z'],
    perles: [[26, 92, 4], [32, 64, 3.4], [52, 51, 3], [34, 128, 2.8], [47, 216, 3.4], [44, 196, 2.6]],
  },
  cristal: {
    haut: 'M118 158C92 158 56 152 24 128C40 126 48 122 54 114C30 104 8 82 -4 48C20 60 34 64 48 64C44 42 54 18 76 0C78 28 86 50 94 72C106 102 115 130 118 158Z',
    bas: 'M118 162C92 162 58 172 34 198C50 197 58 199 66 204C54 220 50 236 52 258C68 238 86 228 98 208C108 190 115 176 118 162Z',
    dedans: ['M110 146C94 144 72 138 52 124C62 122 70 116 74 108C54 100 34 86 22 68C38 76 52 78 64 76C62 60 66 42 74 30C78 54 86 72 92 88C100 108 107 128 110 146Z', 'M108 171C92 173 74 180 58 192C70 193 78 197 82 204C74 212 68 222 66 232C76 220 88 212 95 200C102 188 106 179 108 171Z'],
    perles: [[8, 60, 3.4], [70, 16, 3.4], [34, 126, 3], [52, 66, 2.6], [44, 194, 3], [56, 244, 3.2]],
  },
};

function ailes(type, u) {
  const a = AILES[type] || AILES.papillon;
  const moitie = (cote) => `
    <g class="f-aile f-aile--bas f-aile--${cote}">
      <path d="${a.bas}" fill="url(#${u}ab)" stroke="${TRAIT}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="${a.dedans[1]}" fill="#fff" opacity=".45"/>
      ${a.perles.filter((p) => p[1] >= 160).map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="#fff"/>`).join('')}
    </g>
    <g class="f-aile f-aile--haut f-aile--${cote}">
      <path d="${a.haut}" fill="url(#${u}ah)" stroke="${TRAIT}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="${a.dedans[0]}" fill="#fff" opacity=".4"/>
      ${a.perles.filter((p) => p[1] < 160).map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}" fill="#fff"/>`).join('')}
    </g>`;
  const ex = { bourgeon: 1.46, petale: 1.3, papillon: 1.24, cristal: 1.2 }[type] || 1.24, ey = +(ex * 0.95).toFixed(3);
  const tx = +(130 - 120 * ex).toFixed(1), ty = +(140 - 160 * ey).toFixed(1);
  return `<g class="f-ailes" style="--ex:${ex};--ey:${ey};--tx:${tx}px;--ty:${ty}px" transform="translate(${tx} ${ty}) scale(${ex} ${ey})"><g>${moitie('g')}</g><g transform="translate(240 0) scale(-1 1)">${moitie('d')}</g></g>`;
}

/* --- Coiffures : [derrière, devant] -------------------------------------- */
const MECHE_G = 'M106 72C99 92 104 110 95 128C91 136 85 141 79 143C92 147 105 137 109 121C112 107 108 92 111 78Z';
const MECHE_D = 'M154 72C161 92 156 110 165 128C169 136 175 141 181 143C168 147 155 137 151 121C148 107 152 92 149 78Z';
const RAIE = 'M103 84C97 46 114 33 132 33C151 33 164 47 157 84C156 71 151 61 143 54C135 67 118 73 109 71C105 75 104 79 103 84Z';
const EPAISSE = 'M103 86C96 46 112 33 131 33C150 33 165 47 157 86C156 76 153 69 149 64C146 70 139 74 131 74C134 71 135 67 135 63C128 73 116 76 110 72C106 76 104 81 103 86Z';

function coiffure(nom, u) {
  const c = `fill="url(#${u}ch)" stroke="${TRAIT}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const meche = `fill="none" stroke="${TRAIT}" stroke-width="1.3" stroke-linecap="round" opacity=".4"`;
  const eclat = `fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".6"`;
  const devant = (d) => `<path d="${d}" ${c}/><path d="M113 49C119 42 127 40 135 40M107 60C108 57 109 55 110 53" ${eclat}/>`;
  switch (nom) {
    case 'couettes': return [
      `<path d="M104 82C98 46 114 33 131 33C150 33 163 47 157 82C158 98 152 108 131 108C110 108 103 98 104 82Z" ${c}/>
       <g class="f-cheveux f-cheveux--g"><path d="M106 60C82 40 56 48 50 78C45 104 60 122 48 154C40 178 26 192 10 196C34 206 54 198 64 184C62 200 56 212 46 220C74 218 88 194 86 166C84 138 76 122 84 98C88 84 98 76 107 72Z" ${c}/><path d="M68 72C56 98 72 126 60 160M80 84C70 108 80 134 74 168" ${meche}/><path d="M60 74C57 84 57 94 60 104" ${eclat}/></g>
       <g class="f-cheveux f-cheveux--d"><path d="M155 60C179 40 205 48 211 78C216 104 201 122 213 154C221 178 235 192 251 196C227 206 207 198 197 184C199 200 205 212 215 220C187 218 173 194 175 166C177 138 185 122 177 98C173 84 163 76 154 72Z" ${c}/><path d="M193 72C205 98 189 126 201 160M181 84C191 108 181 134 187 168" ${meche}/></g>`,
      `${devant(EPAISSE)}<g fill="#ffd23f" stroke="${TRAIT}" stroke-width="1.6">${etoile(104, 64, 7, '')}${etoile(157, 64, 7, '')}</g>`];
    case 'chignons': return [
      `<g class="f-cheveux f-cheveux--g"><path d="M106 80C96 108 104 134 90 160C84 172 74 180 64 182C82 190 100 180 106 162C112 142 110 110 116 92Z" ${c}/></g><g class="f-cheveux f-cheveux--d"><path d="M154 80C164 108 156 134 170 160C176 172 186 180 196 182C178 190 160 180 154 162C148 142 150 110 144 92Z" ${c}/></g>
       <circle cx="103" cy="38" r="16" ${c}/><path d="M95 34C97 27 106 26 110 31C113 37 107 43 102 39" ${meche}/>
       <circle cx="158" cy="38" r="16" ${c}/><path d="M150 34C152 27 161 26 165 31C168 37 162 43 157 39" ${meche}/>
       <path d="M104 82C98 46 114 33 131 33C150 33 163 47 157 82C158 98 152 108 131 108C110 108 103 98 104 82Z" ${c}/>`,
      `${devant(EPAISSE)}`];
    case 'queue': return [
      `<g class="f-cheveux f-cheveux--d"><path d="M140 36C160 4 208 10 222 52C232 86 210 106 222 142C230 168 244 178 254 180C234 194 212 184 204 164C206 188 214 200 224 206C198 208 180 190 182 158C184 124 198 104 188 78C180 58 160 52 142 52Z" ${c}/><path d="M168 26C202 36 212 66 206 94C200 120 206 144 218 164M170 40C194 50 200 76 196 98C190 126 190 150 200 180" ${meche}/><path d="M178 22C190 24 200 32 206 42" ${eclat}/></g>
       <path d="M104 82C98 46 114 33 131 33C150 33 163 47 157 82C158 98 152 108 131 108C110 108 103 98 104 82Z" ${c}/>`,
      `${devant(RAIE)}<path d="${MECHE_G}" ${c}/><path d="M138 34L153 27L156 45L144 49Z" fill="#ffd23f" stroke="${TRAIT}" stroke-width="1.8" stroke-linejoin="round"/>`];
    case 'boucles': return [
      `<g class="f-cheveux f-cheveux--g"><path d="M131 24C118 14 100 18 96 32C82 28 72 42 76 54C62 58 58 76 68 86C56 94 56 112 68 118C58 130 64 146 78 148C74 162 88 174 100 168C108 180 124 178 130 168C138 178 154 180 162 168C174 174 188 162 184 148C198 146 204 130 194 118C206 112 206 94 194 86C204 76 200 58 186 54C190 42 180 28 166 32C162 18 144 14 131 24Z" ${c}/><path d="M80 66C88 66 92 72 88 78M74 100C82 98 88 104 84 112M84 134C92 130 98 138 94 144M182 66C174 66 170 72 174 78M188 100C180 98 174 104 178 112M178 134C170 130 164 138 168 144" ${meche}/></g>`,
      `<path d="M102 88C92 76 98 60 108 58C106 44 122 36 131 42C141 35 157 43 155 58C166 60 170 76 159 88C156 80 152 76 148 74C144 66 135 65 131 70C126 65 117 66 114 74C109 76 105 80 102 88Z" ${c}/><path d="M114 53C118 48 124 47 128 49" ${eclat}/>`];
    default: return [
      `<g class="f-cheveux f-cheveux--g"><path d="M103 80C96 44 114 31 132 31C152 31 166 46 159 78C166 106 192 120 190 154C188 184 204 204 226 210C206 222 182 212 174 194C176 212 184 226 196 234C168 238 150 218 150 192L112 192C112 220 94 242 64 240C78 230 86 216 86 200C74 216 52 222 32 212C56 202 72 182 72 154C72 120 96 108 103 80Z" ${c}/><path d="M98 112C82 132 88 164 70 198M106 130C98 160 104 190 84 226M164 112C178 132 172 164 190 196M158 130C164 160 158 190 178 222" ${meche}/><path d="M84 128C80 138 79 146 80 154" ${eclat}/></g>`,
      `${devant(RAIE)}<path d="${MECHE_G}" ${c}/><path d="${MECHE_D}" ${c}/>`];
  }
}

/* --- Visage --------------------------------------------------------------- */
function visage(u, dort) {
  const oeil = (x, s) => dort
    ? `<path d="M${x - 8} 82Q${x} 89 ${x + 8} 82" fill="none" stroke="${TRAIT}" stroke-width="2.4" stroke-linecap="round"/><path d="M${x + s * 8} 82l${s * 4} 2M${x + s * 5} 85l${s * 3} 3.500" stroke="${TRAIT}" stroke-width="1.6" stroke-linecap="round"/>`
    : `<g class="f-oeil">
        <path d="M${x - s * 7} 84C${x - s * 7} 74 ${x + s * 5} 70 ${x + s * 9} 77C${x + s * 9} 88 ${x + s * 3} 92 ${x - s * 1} 91.500C${x - s * 5} 91 ${x - s * 7} 88 ${x - s * 7} 84Z" fill="#fff"/>
        <ellipse cx="${x + s * 0.6}" cy="82.600" rx="6" ry="8" fill="url(#${u}oe)"/><ellipse cx="${x + s * 0.6}" cy="83.600" rx="2.800" ry="4.200" fill="#2a0d45"/>
        <circle cx="${x - 1.6}" cy="79" r="2.300" fill="#fff"/><circle cx="${x + 2.8}" cy="86.600" r="1.200" fill="#fff"/>
        <path d="M${x - s * 7.500} 82C${x - s * 5} 72 ${x + s * 5} 69 ${x + s * 9.500} 77L${x + s * 14} 73.500" fill="none" stroke="${TRAIT}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M${x + s * 9} 79l${s * 4.500} -.5" stroke="${TRAIT}" stroke-width="1.700" stroke-linecap="round"/></g>
      <path d="M${x - s * 6} 69Q${x + s * 3} 63.500 ${x + s * 10} 67.500" fill="none" stroke="${TRAIT}" stroke-width="1.500" stroke-linecap="round" opacity=".75"/>`;
  return `
    <path d="M131 46C149 46 156 62 155 79C154 95 143 105 131 111C119 105 108 95 107 79C106 62 113 46 131 46Z" fill="url(#${u}pe)" stroke="${TRAIT}" stroke-width="2"/>
    <ellipse cx="114.500" cy="94" rx="5" ry="3" fill="#ff5fa8" opacity=".45"/><ellipse cx="147.500" cy="94" rx="5" ry="3" fill="#ff5fa8" opacity=".45"/>
    ${oeil(119, -1)}${oeil(143, 1)}
    ${dort ? '<path d="M127 100.500Q131 103 135 100.500" fill="none" stroke="#c2296f" stroke-width="2" stroke-linecap="round"/>'
      : '<path d="M124.500 98.500Q131 102 137.500 98.500Q136 105.500 131 105.500Q126 105.500 124.500 98.500Z" fill="#fff" stroke="#d1287a" stroke-width="1.900" stroke-linejoin="round"/>'}
    <path d="M130 93.500q1.400 1 2.600 0" fill="none" stroke="#b5654d" stroke-width="1.300" stroke-linecap="round"/>`;
}

export function etoile(cx, cy, r, attrs) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.46 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `<path d="${d}Z" ${attrs}/>`;
}

/* Un membre : un trait épais bordé d'un trait plus épais encore. */
const membre = (d, w, couleur) => `<path d="${d}" fill="none" stroke="${TRAIT}" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${couleur}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Une photo qui a des ailes : celles de son étape, derrière le cadre. */
export function portrait(photo, { ailes: type = 'papillon', voile = ['#ffb3df', '#d9c2ff', '#9fe8f7'] } = {}) {
  const u = `por${++serie}-`, d = (n, x, y, c1, c2) => `<linearGradient id="${u}${n}" x1="0" y1="${x}" x2="1" y2="${y}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  return `<span class="portrait"><svg class="fee" viewBox="-22 10 306 250" aria-hidden="true"><defs>${d('ah', 0, 1, voile[2], voile[0])}${d('ab', 1, 0, voile[0], voile[2])}</defs>${ailes(type, u)}</svg><img src="${photo}" alt="Votre photo"></span>`;
}

/**
 * Dessine une fée.
 * @param {object} o peau, cheveux, coiffure, ailes, tenue: [clair, foncé], voile: [a, b, c], dort
 */
export function fee(o = {}) {
  const u = `fee${++serie}-`;
  const peau = PEAUX[o.peau] || PEAUX.peche;
  const ch = CHEVEUX[o.cheveux] || CHEVEUX.rose;
  const tenue = o.tenue || ['#ff9bd6', '#ff3fa8'];
  const voile = o.voile || ['#ffb3df', '#d9c2ff', '#9fe8f7'];
  const yeux = o.yeux || ['#19b8d6', '#6a35c9'];
  const [derriere, devant] = coiffure(o.coiffure || 'longs', u);
  const p = `fill="url(#${u}pe)" stroke="${TRAIT}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
  const t = `fill="url(#${u}te)" stroke="${TRAIT}" stroke-width="2" stroke-linejoin="round"`;
  const or = 'fill="none" stroke="#ffd23f" stroke-linecap="round"';
  return `<svg class="fee ${o.dort ? 'fee--dort' : ''}" viewBox="-22 -48 306 398" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${u}pe" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="${peau[0]}"/><stop offset="1" stop-color="${peau[1]}"/></linearGradient>
    <linearGradient id="${u}ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ch[0]}"/><stop offset="1" stop-color="${ch[1]}"/></linearGradient>
    <linearGradient id="${u}te" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tenue[0]}"/><stop offset="1" stop-color="${tenue[1]}"/></linearGradient>
    <linearGradient id="${u}ah" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${voile[2]}" stop-opacity=".95"/><stop offset=".5" stop-color="${voile[1]}" stop-opacity=".88"/><stop offset="1" stop-color="${voile[0]}" stop-opacity=".9"/></linearGradient>
    <linearGradient id="${u}ab" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${voile[0]}" stop-opacity=".95"/><stop offset="1" stop-color="${voile[2]}" stop-opacity=".88"/></linearGradient>
    <linearGradient id="${u}oe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${yeux[1]}"/><stop offset="1" stop-color="${yeux[0]}"/></linearGradient>
    <radialGradient id="${u}so"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff6c4" stop-opacity=".9"/><stop offset="1" stop-color="${tenue[0]}" stop-opacity="0"/></radialGradient>
  </defs>
  ${ailes(o.ailes || 'papillon', u)}
  <g class="f-corps">
    ${derriere}
    <g class="f-voile"><path d="M118 172C100 196 84 226 62 246C82 250 98 240 106 228C104 246 98 260 88 270C112 264 126 236 131 206C138 236 150 262 176 268C166 258 160 246 158 228C166 240 182 248 200 244C178 226 162 196 144 172Z" fill="url(#${u}ab)" stroke="${TRAIT}" stroke-width="1.600" stroke-linejoin="round" opacity=".92"/></g>
    <g class="f-jambe f-jambe--d">
      <path d="M130 192C134 214 142 232 148 248C154 266 158 284 162 300L172 297C170 280 166 262 160 246C156 228 152 210 149 192Z" ${p}/>
      <path d="M145 243Q153 247 162 240C169 260 172 280 174 296C180 306 184 316 182 326C178 332 170 326 166 316C160 300 152 268 145 243Z" ${t}/>
      <path d="M145 243Q154 248 162 240" ${or} stroke-width="4"/>
      ${etoile(161, 262, 4.6, 'fill="#fff"')}
    </g>
    <g class="f-jambe f-jambe--g">
      <path d="M112 192C111 214 113 232 115 250C117 270 119 290 120 306L129 306C131 288 131 268 130 250C131 230 132 212 132 192Z" ${p}/>
      <path d="M112 248Q122 254 132 248C133 270 131 292 130 306C132 318 132 330 126 340C120 342 116 334 117 322C119 300 114 272 112 248Z" ${t}/>
      <path d="M112 248Q122 255 132 248" ${or} stroke-width="4"/>
      ${etoile(122.500, 270, 4.6, 'fill="#fff"')}
    </g>
    <g class="f-bras f-bras--g">
      ${membre('M113 128C102 136 92 146 87 156C94 164 102 169 111 172', 8, peau[0])}
      ${membre('M88 157C94 164 100 168 106 170', 8, tenue[0])}
    </g>
    <path d="M126 104L126 119L136 119L136 104Z" ${p}/>
    <path d="M113 122C119 118 143 118 149 122C153 126 151 134 149 142C146 150 143 156 143 162L119 162C119 156 116 150 113 142C111 134 109 126 113 122Z" ${p}/>
    <path d="M112 134C117 128 125 128 131 134C137 128 145 128 150 134C149 144 143 152 143 162C145 170 148 174 149 180L113 180C114 174 117 170 119 162C119 152 113 144 112 134Z" ${t}/>
    <path d="M149 132C151 126 149 121 144 119" fill="none" stroke="${TRAIT}" stroke-width="7" stroke-linecap="round"/><path d="M149 132C151 126 149 121 144 119" fill="none" stroke="${tenue[1]}" stroke-width="3.400" stroke-linecap="round"/>
    <path d="M122 140C126 150 126 158 124 166M140 140C136 150 136 158 138 166" fill="none" stroke="#fff" stroke-width="1.400" stroke-linecap="round" opacity=".6"/>
    <g class="f-jupe">
      <path d="M116 168C102 180 92 196 90 212C98 214 104 210 108 204C110 214 118 218 124 210C128 218 136 218 139 210C145 218 153 213 155 204C159 210 166 213 173 210C170 194 160 180 146 168Z" ${t}/>
      <path d="M114 176C108 186 106 196 108 204M124 178C122 190 122 200 124 210M138 178C140 190 140 200 139 210M148 176C154 186 156 196 155 204" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".7"/>
      <path d="M114 169Q131 178 148 169" ${or} stroke-width="4.500"/>
    </g>
    ${etoile(131, 173, 6, `fill="#fff3b8" stroke="${TRAIT}" stroke-width="1.500" stroke-linejoin="round"`)}
    <g class="f-tete">
      <path d="M108 80C98 74 92 76 88 80C94 90 102 92 109 90Z" ${p}/><path d="M154 80C164 74 170 76 174 80C168 90 160 92 153 90Z" ${p}/>
      ${visage(u, o.dort)}
      <path d="M105 95l0 5M157 95l0 5" stroke="#ffd23f" stroke-width="2" stroke-linecap="round"/>${etoile(105, 103, 3.4, 'fill="#ffd23f"')}${etoile(157, 103, 3.4, 'fill="#ffd23f"')}
      ${devant}
      <g class="f-diademe"><path d="M113 47Q131 35 149 47" ${or} stroke-width="3.600"/><path d="M113 47Q131 35 149 47" fill="none" stroke="#fff3b8" stroke-width="1.200"/>${etoile(131, 36, 8, `fill="#ffd23f" stroke="${TRAIT}" stroke-width="1.700" stroke-linejoin="round"`)}<circle cx="131" cy="36.500" r="2.300" fill="#ff4fb0"/></g>
    </g>
    <g class="f-bras f-bras--d">
      ${membre('M149 128C162 136 174 138 184 132C192 124 198 114 201 104', 8, peau[0])}
      ${membre('M184 132C190 126 195 119 198 112', 8, tenue[0])}
      <path d="M196 102C194 96 198 90 201 94C201 88 206 86 207 93C210 90 213 93 210 98C209 104 205 108 201 107Z" ${p}/>
      <g class="f-sort"><circle cx="208" cy="72" r="30" fill="url(#${u}so)"/>${etoile(208, 72, 12, `fill="#ffd23f" stroke="${TRAIT}" stroke-width="1.800" stroke-linejoin="round"`)}<path d="M203 69Q205 65 208 65" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        <path d="M226 52l1.600 4.400 4.400 1.600-4.400 1.600-1.600 4.400-1.600-4.400-4.400-1.600 4.400-1.600ZM188 50l1.200 3.200 3.200 1.200-3.200 1.200-1.200 3.200-1.200-3.200-3.200-1.200 3.200-1.200Z" fill="#fff"/></g>
    </g>
  </g>
</svg>`;
}

/* --- Le club : une fée par geste du quotidien ----------------------------- */
export const CLUB = {
  lactea: { nom: 'Lactéa', role: 'la fée des biberons', peau: 'peche', cheveux: 'rose', coiffure: 'couettes', ailes: 'papillon', tenue: ['#ffb3df', '#ff2fa0'], voile: ['#ff8fd0', '#ffd0ea', '#fff1a8'], yeux: ['#ff7ac4', '#8a1fb0'] },
  selene: { nom: 'Sélène', role: 'la fée des dodos', peau: 'cacao', cheveux: 'lilas', coiffure: 'longs', ailes: 'cristal', tenue: ['#c9b4ff', '#5b3bd6'], voile: ['#b89cff', '#8fb4ff', '#d9f3ff'], yeux: ['#ffd23f', '#b0641f'] },
  ondine: { nom: 'Ondine', role: 'la fée du change et du bain', peau: 'porcelaine', cheveux: 'lagon', coiffure: 'queue', ailes: 'petale', tenue: ['#a8f3f8', '#0f9cc4'], voile: ['#8ee6f5', '#c9fbe9', '#ffffff'], yeux: ['#2fd0c0', '#14567f'] },
  florine: { nom: 'Florine', role: 'la fée des petits soins', peau: 'miel', cheveux: 'chatain', coiffure: 'chignons', ailes: 'petale', tenue: ['#d2f7b0', '#36a862'], voile: ['#b6eb94', '#fff1a8', '#ffd0ea'], yeux: ['#6fd06a', '#1f6b45'] },
  solea: { nom: 'Soléa', role: 'la fée de l’éveil', peau: 'caramel', cheveux: 'brun', coiffure: 'boucles', ailes: 'papillon', tenue: ['#ffe88a', '#ff8f1f'], voile: ['#ffd23f', '#ffc2a1', '#ff9bd6'], yeux: ['#ffb02e', '#8a3a0a'] },
};
