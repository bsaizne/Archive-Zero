/* ARCHIVE ZERO v0.21.0 — Solid pictogram icon set (zero emoji, zero external images).
   Rebuilt from the original etched outlines: at 16px a 1.65px outline with 4-6 inner detail lines
   blurred into noise, so every glyph is now a solid silhouette on the same 24 grid with a 2.6px line weight. */

const SVG_BASE = 'viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"';
const LINE = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const BOLD = 'fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"';

export const SIGILS = {
  // Verbs
  work: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zm0 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/><rect x="10.4" y="1" width="3.2" height="5"/><rect x="10.4" y="18" width="3.2" height="5"/><rect x="1" y="10.4" width="5" height="3.2"/><rect x="18" y="10.4" width="5" height="3.2"/></svg>`,
  study: `<svg ${SVG_BASE}><circle cx="6.8" cy="15" r="5.5"/><circle cx="17.2" cy="15" r="5.5"/><rect x="5" y="4.5" width="4" height="6.5"/><rect x="15" y="4.5" width="4" height="6.5"/><rect x="9" y="11" width="6" height="3"/></svg>`,
  unseal: `<svg ${SVG_BASE}><path ${LINE} d="M6 2.5h8l5 5v14H6z"/><circle cx="12" cy="15" r="3.4"/></svg>`,
  talk: `<svg ${SVG_BASE}><path d="M3 3.5h18v12H11l-5 4.5V15.5H3z"/></svg>`,
  time: `<svg ${SVG_BASE}><path d="M5 2h14v3.4c0 3.2-2.8 5.2-4.8 6.6 2 1.4 4.8 3.4 4.8 6.6V22H5v-3.4c0-3.2 2.8-5.2 4.8-6.6C7.8 10.6 5 8.6 5 5.4z"/></svg>`,
  breach: `<svg ${SVG_BASE}><polygon points="12,1.5 14.5,6 19.4,4.6 18,9.5 22.5,12 18,14.5 19.4,19.4 14.5,18 12,22.5 9.5,18 4.6,19.4 6,14.5 1.5,12 6,9.5 4.6,4.6 9.5,6"/></svg>`,

  // Aspects
  anomaly: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 1.5L22.5 12 12 22.5 1.5 12zm0 6.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>`,
  personnel: `<svg ${SVG_BASE}><circle cx="12" cy="7" r="4.6"/><path d="M3 21.5c0-5 4-8 9-8s9 3 9 8z"/></svg>`,
  energy: `<svg ${SVG_BASE}><path d="M14.5 1.5L4 13.5h6.5L8.5 22.5 20 9.5h-6.5z"/></svg>`,
  protocol: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 1.5l8.5 3v6.8c0 5.2-3.6 9-8.5 11.2-4.9-2.2-8.5-6-8.5-11.2V4.5zm-1.5 6v2.8H7.7v3h2.8v2.8h3v-2.8h2.8v-3h-2.8V7.5z"/></svg>`,
  ego: `<svg ${SVG_BASE}><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></svg>`,
  pouch: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M2 5.5h20v13H2zm10 3.2a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z"/></svg>`,
  clue: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M5 1.5h9.5L20 7v15.5H5zm3 7.5v2.4h9V9zm0 4.6v2.4h9v-2.4zm0 4.6v2.2h5.5v-2.2z"/></svg>`,
  danger: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 2l10.5 19.5h-21zm-1.4 6.5v6.2h2.8V8.5zm0 8v2.8h2.8v-2.8z"/></svg>`,
  suppression: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zm0 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/><rect x="10.6" y="1" width="2.8" height="5"/><rect x="10.6" y="18" width="2.8" height="5"/><rect x="1" y="10.6" width="5" height="2.8"/><rect x="18" y="10.6" width="5" height="2.8"/></svg>`,
  memetic: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 4.5c5.2 0 9.2 4.3 10.5 7.5C21.2 15.2 17.2 19.5 12 19.5S2.8 15.2 1.5 12C2.8 8.8 6.8 4.5 12 4.5zm0 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/></svg>`,
  fear: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zM8.4 8a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zm7.2 0a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM7 15.2h10v2.4H7z"/></svg>`,
  archive: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M2 3.5h20v5H2zm2.5 6.5h15v10.5h-15zm4.5 3v2.6h6v-2.6z"/></svg>`,

  // Protocols & tools
  sra: `<svg ${SVG_BASE}><circle cx="12" cy="4.5" r="3"/><rect x="10.7" y="6" width="2.6" height="15"/><rect x="6.5" y="9.5" width="11" height="2.6"/><path d="M3 13.5h3.4c0 3.4 2.4 5.6 5.6 5.6s5.6-2.2 5.6-5.6H21c0 5.4-3.9 8.8-9 8.8s-9-3.4-9-8.8z"/></svg>`,
  mirror: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M2.5 2.5h19v19h-19zm9.5 4.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>`,
  faraday: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M2.5 2.5h19v19h-19zm4 4v11h3.5v-11zm7.5 0v11h3.5v-11z"/></svg>`,
  amnestics: `<svg ${SVG_BASE}><path d="M9 2h6v2.4h-1.3v4L19 18.2c1.1 2-.4 3.8-2.6 3.8H7.6c-2.2 0-3.7-1.8-2.6-3.8l5.3-9.8v-4H9z"/></svg>`,
  mnestics: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M12 1.5c4.2 5.2 7 8.6 7 12.2a7 7 0 0 1-14 0c0-3.6 2.8-7 7-12.2zm0 8.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4z"/></svg>`,
  wrench: `<svg ${SVG_BASE}><path d="M20.8 6.4l-3.4 3.4-3-3 3.4-3.4a5.8 5.8 0 0 0-7.4 7.2L2.8 18.2l3 3 7.6-7.6a5.8 5.8 0 0 0 7.4-7.2z"/></svg>`,
  upgrade: `<svg ${SVG_BASE}><path d="M12 1.5l9 10h-5.5v7.5h-7V11.5H3z"/><rect x="4.5" y="20" width="15" height="2.5"/></svg>`,
  rest: `<svg ${SVG_BASE}><path d="M8.5 2h7v6.5H22v7h-6.5V22h-7v-6.5H2v-7h6.5z"/></svg>`,
  dispatch: `<svg ${SVG_BASE}><path d="M2 9.5h12.5V4.5L22 12l-7.5 7.5v-5H2z"/></svg>`,

  // Weather
  clear: `<svg ${SVG_BASE}><circle cx="12" cy="12" r="5.2"/><rect x="10.6" y="1" width="2.8" height="4.2"/><rect x="10.6" y="18.8" width="2.8" height="4.2"/><rect x="1" y="10.6" width="4.2" height="2.8"/><rect x="18.8" y="10.6" width="4.2" height="2.8"/><circle cx="4.8" cy="4.8" r="1.7"/><circle cx="19.2" cy="4.8" r="1.7"/><circle cx="4.8" cy="19.2" r="1.7"/><circle cx="19.2" cy="19.2" r="1.7"/></svg>`,
  dusk: `<svg ${SVG_BASE}><path d="M14.5 2A10 10 0 1 0 22 14.5 7.8 7.8 0 0 1 14.5 2z"/></svg>`,
  rain: `<svg ${SVG_BASE}><path d="M7 14.5a5 5 0 0 1 .5-10A6.5 6.5 0 0 1 19.5 7 3.8 3.8 0 0 1 19 14.5z"/><rect x="6.6" y="16.5" width="2.6" height="5.5" rx="1.3"/><rect x="10.7" y="17.5" width="2.6" height="5.5" rx="1.3"/><rect x="14.8" y="16.5" width="2.6" height="5.5" rx="1.3"/></svg>`,
  aurora: `<svg ${SVG_BASE}><path d="M2 8c3-4 6-4 9 0s6 4 9 0v4.5c-3 4-6 4-9 0s-6-4-9 0z"/><path d="M2 15.5c3-4 6-4 9 0s6 4 9 0V20c-3 4-6 4-9 0s-6-4-9 0z"/></svg>`,
  embers: `<svg ${SVG_BASE}><path d="M12 1.5c3.6 4.2 6.8 7.6 6.8 12.4a6.8 6.8 0 0 1-13.6 0c0-2.6 1-4.7 2.6-6.2.3 2.1 1.3 3.2 2.7 3.4C10.2 8 10.8 5 12 1.5z"/></svg>`,

  // HUD / utility
  pause: `<svg ${SVG_BASE}><rect x="5" y="3.5" width="5.2" height="17"/><rect x="13.8" y="3.5" width="5.2" height="17"/></svg>`,
  play: `<svg ${SVG_BASE}><path d="M6 3l15 9-15 9z"/></svg>`,
  fast: `<svg ${SVG_BASE}><path d="M2 3l9.5 9L2 21z"/><path d="M12.5 3l9.5 9-9.5 9z"/></svg>`,
  center: `<svg ${SVG_BASE}><path d="M4 2.5l16.5 9.2-7.3 1.7L10.5 20.5z"/></svg>`,
  magnet: `<svg ${SVG_BASE}><path d="M3.5 3h5.2v9a3.3 3.3 0 0 0 6.6 0V3h5.2v9a8.5 8.5 0 0 1-17 0z"/></svg>`,
  split: `<svg ${SVG_BASE}><rect x="10.7" y="10" width="2.6" height="12"/><path d="M12 11L3 4h5l4 3.5z"/><path d="M12 11l9-7h-5l-4 3.5z"/></svg>`,
  check: `<svg ${SVG_BASE}><path ${BOLD} d="M3.5 12.5l5.5 5.5L20.5 6"/></svg>`,
  close: `<svg ${SVG_BASE}><path ${BOLD} d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>`,
  tidy: `<svg ${SVG_BASE}><rect x="2.5" y="2.5" width="8.5" height="8.5"/><rect x="13" y="2.5" width="8.5" height="8.5"/><rect x="2.5" y="13" width="8.5" height="8.5"/><rect x="13" y="13" width="8.5" height="8.5"/></svg>`,
  reset: `<svg ${SVG_BASE}><path ${LINE} d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M21 2.5v7h-7z"/></svg>`,
  door: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M4.5 1.5h15v21h-15zm9.5 9.5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z"/></svg>`,
  lock: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M4.5 10h15v11.5h-15zm7.5 4a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z"/><path ${LINE} d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg>`,
  unlock: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M4.5 10h15v11.5h-15zm7.5 4a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z"/><path ${LINE} d="M8 10V7.5a4 4 0 0 1 7.6-1.7"/></svg>`,
  elevator: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M3.5 1.5h17v21h-17zM12 5l4.5 5.5h-9zm0 14l-4.5-5.5h9z"/></svg>`,
  bulkhead: `<svg ${SVG_BASE}><path fill-rule="evenodd" d="M2.5 1.5h19v21h-19zm3 3.5v14h13V5zm2 4v2.4h9V9zm0 5v2.4h9V14z"/></svg>`,
  facility: `<svg ${SVG_BASE}><path d="M12 2l10 7v13h-6v-7H8v7H2V9z"/></svg>`,
  cctv: `<svg ${SVG_BASE}><path d="M2 7h13v9H2z"/><path d="M15 9.5l7-3v10l-7-3z"/><rect x="5" y="16" width="3" height="5"/></svg>`,
  shield: `<svg ${SVG_BASE}><path d="M12 1.5l8.5 3v6.8c0 5.2-3.6 9-8.5 11.2-4.9-2.2-8.5-6-8.5-11.2V4.5z"/></svg>`,
};

export function sigil(name, cls = 'sigil-ico') {
  const raw = SIGILS[name] || SIGILS.anomaly;
  return `<span class="${cls}">${raw}</span>`;
}
