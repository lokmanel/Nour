/* Pictogrammes maison : aplats colorés, contour prune. */
const T = 'stroke="var(--trait)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
const L = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const E = 'M16 4.500l3.400 7 7.600 1-5.600 5.300 1.400 7.700-6.800-3.700-6.800 3.700 1.400-7.700L5 12.500l7.600-1z';
const D = {
  bib: `<path d="M12.500 10h7M13 10V7.500C13 5 14.500 3 16 3s3 2 3 4.500V10" fill="#ffe0b8" ${T}/><path d="M10 10.500h12v3.500c1.500 1 2 2.500 2 4.500v7c0 2-1.500 3.500-3.500 3.500h-9C9.500 29 8 27.500 8 25.500v-7c0-2 .5-3.500 2-4.500z" fill="#fff" ${T}/><path d="M9.200 19.500c2.300-1.200 4.500 1.200 6.800 0s4.500-1.200 6.800 0v6c0 1.300-.9 2.300-2.300 2.300h-9c-1.400 0-2.300-1-2.300-2.300z" fill="#ff8fd0"/><path d="M19 16.500h2.500M19 20h2.500M19 23.500h2.500" fill="none" ${T} stroke-width="1.600"/>`,
  dodo: `<path d="M25.500 20.500A11.500 11.500 0 1 1 13.200 4.800a9.300 9.300 0 0 0 12.300 15.700z" fill="#c9a4ff" ${T}/><path d="M22 4l1.300 3 3 1.300-3 1.300L22 12.600l-1.300-3-3-1.300 3-1.300z" fill="#ffd23f" ${T} stroke-width="1.500"/>`,
  couche: `<path d="M4 9.500h24c.6 0 1 .5.900 1.100C28 18.500 23.500 25 16 25S4 18.500 3.100 10.600c-.1-.6.3-1.100.9-1.100z" fill="#8ee6f5" ${T}/><path d="M4 15.500c3.500 0 6 3 6.200 7.500M28 15.500c-3.500 0-6 3-6.200 7.500" fill="none" ${T}/><path d="M16 13.500c1-1.800 3.700-1 3.400 1-.2 1.500-1.900 2.500-3.400 3.700-1.500-1.200-3.200-2.200-3.400-3.700-.3-2 2.400-2.800 3.400-1z" fill="#ff4fb0"/>`,
  repas: `<path d="M4 15h20c0 6-4 10-10 10S4 21 4 15z" fill="#ffb066" ${T}/><path d="M6.500 15c.5-3.500 3.500-5 7.500-5s7 1.500 7.500 5" fill="#c5f0a4" ${T}/><path d="M22 12l5.500-7" fill="none" ${T} stroke-width="3"/>`,
  bain: `<path d="M3.500 15.500h25c0 6-3.500 9.500-8 9.500h-9c-4.500 0-8-3.500-8-9.500z" fill="#fff" ${T}/><path d="M9 25l-1.500 3M23 25l1.500 3" fill="none" ${T}/><circle cx="11" cy="11" r="3.200" fill="#8ee6f5" ${T}/><circle cx="17.500" cy="8" r="4" fill="#c9f4fb" ${T}/><circle cx="22.500" cy="12" r="2.600" fill="#8ee6f5" ${T}/>`,
  vitd: `<circle cx="16" cy="16" r="6.800" fill="#ffd23f" ${T}/><path d="M16 3v3M16 26v3M3 16h3M26 16h3M6.800 6.800L9 9M23 23l2.200 2.200M25.200 6.800L23 9M9 23l-2.200 2.200" fill="none" ${T}/>`,
  med: `<g transform="rotate(-40 16 16)"><rect x="4" y="10.500" width="24" height="11" rx="5.500" fill="#fff" ${T}/><path d="M16 10.500h6.500a5.500 5.500 0 0 1 0 11H16z" fill="#ff8fd0" ${T}/></g>`,
  temp: `<path d="M13 18.500V7a3.500 3.500 0 0 1 7 0v11.500a6 6 0 1 1-7 0z" fill="#fff" ${T}/><circle cx="16.500" cy="23" r="3" fill="#ff4f7a"/><path d="M16.500 21V11" stroke="#ff4f7a" stroke-width="2.400" stroke-linecap="round"/>`,
  poids: `<path d="M7 11h18l2.500 15.500a1.500 1.500 0 0 1-1.500 1.700H6a1.500 1.500 0 0 1-1.500-1.700z" fill="#c5f0a4" ${T}/><path d="M10 11a6 6 0 0 1 12 0" fill="#fff" ${T}/><path d="M16 11l2.500-3" fill="none" ${T}/>`,
  ventre: `<path d="M3 24.500h26" fill="none" ${T}/><circle cx="10" cy="14" r="5.500" fill="#ffdcc2" ${T}/><path d="M13 18.500c5-2 12-1.500 14.500 6H9.500c0-2.500 1.500-5 3.500-6z" fill="#ffd23f" ${T}/><path d="M8.500 13.500h.1M11.500 13.500h.1" ${T}/>`,
  note: `<path d="M7 4h14l5 5v17.500a1.500 1.500 0 0 1-1.500 1.500h-17A1.500 1.500 0 0 1 6 26.500v-21A1.500 1.500 0 0 1 7 4z" fill="#fff4c2" ${T}/><path d="M11 13h10M11 18h10M11 23h6" fill="none" ${T} stroke-width="1.800"/>`,
  maison: `<path d="M5 14.500L16 5l11 9.500V26a1.500 1.500 0 0 1-1.500 1.500H19V20h-6v7.500H6.500A1.500 1.500 0 0 1 5 26z" ${L}/>`,
  carnet: `<path d="M8 4.500h15.500A1.500 1.500 0 0 1 25 6v20a1.500 1.500 0 0 1-1.500 1.500H8.500A2.500 2.500 0 0 1 6 25V6.500a2 2 0 0 1 2-2zM10.500 4.500v23" ${L}/><path d="M17.800 10.500l1.300 2.700 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900" ${L} stroke-width="1.700"/>`,
  rituel: `<path d="M26 19A10.500 10.500 0 1 1 14 5.500 8.500 8.500 0 0 0 26 19z" ${L}/><path d="M20.500 6.500l.9 2.100 2.100.9-2.100.9-.9 2.100-.9-2.100-2.100-.9 2.100-.9z" ${L} stroke-width="1.600"/>`,
  papillon: `<path d="M16 12c-2-6-9-8.500-11.500-5.500S6 16.500 16 16.500c10 0 14-7 11.500-10S18 6 16 12zM16 16.500c-5 0-8.500 3-7.500 6.500s6 3 7.500-2c1.500 5 6.500 5.500 7.500 2s-2.500-6.500-7.500-6.500zM16 10v14" ${L}/>`,
  baguette: `<path d="M6 27L18.500 14.500" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path transform="translate(7.500 -4) scale(.98)" d="${E}" fill="#ffd23f" stroke="#3d1466" stroke-width="2" stroke-linejoin="round"/><path d="M7 8l1.100 2.600 2.600 1.100-2.600 1.100L7 15.400l-1.100-2.600-2.600-1.100 2.600-1.100z" fill="#fff"/>`,
  reglage: `<path d="M5 9.500h11M22 9.500h5M5 22.500h5M16 22.500h11" ${L}/><circle cx="19" cy="9.500" r="3" ${L}/><circle cx="13" cy="22.500" r="3" ${L}/>`,
  fermer: `<path d="M8 8l16 16M24 8L8 24" ${L} stroke-width="3"/>`, moins: `<path d="M8 16h16" ${L} stroke-width="3.400"/>`, plus: `<path d="M16 8v16M8 16h16" ${L} stroke-width="3.400"/>`,
  ok: `<path d="M7 17l6 6L25.500 9.500" ${L} stroke-width="3.600"/>`, chevron: `<path d="M12 7l9 9-9 9" ${L} stroke-width="3"/>`, gauche: `<path d="M20 7l-9 9 9 9" ${L} stroke-width="3"/>`,
  partage: `<path d="M16 20V5M10.500 10L16 4.500 21.500 10M9 14.500H7.500A1.500 1.500 0 0 0 6 16v10a1.500 1.500 0 0 0 1.500 1.500h17A1.500 1.500 0 0 0 26 26V16a1.500 1.500 0 0 0-1.500-1.500H23" ${L}/>`,
  crayon: `<path d="M6 26l1.500-6L21 6.500l4.500 4.500L12 24.500z" ${L}/>`, poubelle: `<path d="M6 9h20M12 9V6h8v3M8.500 9l1.200 17.500h12.600L23.500 9M13.500 14v8M18.500 14v8" ${L}/>`,
  tel: `<path d="M11.500 5H7.200A2.200 2.200 0 0 0 5 7.300C5.500 18 14 26.500 24.700 27a2.200 2.200 0 0 0 2.300-2.200v-4.300l-6-2-2.200 2.800a17 17 0 0 1-8.100-8.100L13.500 11z" ${L}/>`,
  alerte: `<path d="M16 5l12 21.500H4z" ${L}/><path d="M16 13v6M16 22.800v.1" ${L} stroke-width="3"/>`,
  etoile: `<path d="${E}" fill="#ffd23f" ${T}/>`,
};
export const icone = (nom, classe = '') => `<svg class="ico ${classe}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${D[nom] || D.etoile}</svg>`;
