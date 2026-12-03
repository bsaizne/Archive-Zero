/* Custom Etched Copperplate / Archival Geometric SVG Sigils — ZERO EMOJI SYSTEM */

const SVG_BASE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const SIGILS = {
  // Verbs (Large etched geometric emblems)
  work: `<svg ${SVG_BASE}><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/><path d="M12 8.8L14.8 13.6H9.2Z" stroke-width="1.2"/></svg>`,
  study: `<svg ${SVG_BASE}><circle cx="9.5" cy="12" r="6"/><circle cx="14.5" cy="12" r="6"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><path d="M12 3v2M12 19v2"/></svg>`,
  unseal: `<svg ${SVG_BASE}><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M4 8.5h16" stroke-dasharray="2.2 2"/><circle cx="12" cy="14" r="3"/><path d="M12 11v-2M9.5 14H8M16 14h-1.5"/></svg>`,
  talk: `<svg ${SVG_BASE}><path d="M12 20V9"/><circle cx="12" cy="7" r="2"/><path d="M7.5 10.5a6.5 6.5 0 0 1 0-7M16.5 3.5a6.5 6.5 0 0 1 0 7"/><path d="M4.5 13a10 10 0 0 1 0-11M19.5 2a10 10 0 0 1 0 11"/><path d="M8 20h8"/></svg>`,
  time: `<svg ${SVG_BASE}><path d="M6.5 3h11M6.5 21h11"/><path d="M8 3c0 4.8 4 6.2 4 9s-4 4.2-4 9"/><path d="M16 3c0 4.8-4 6.2-4 9s4 4.2 4 9"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>`,
  breach: `<svg ${SVG_BASE}><polygon points="12,2.5 21,7.5 21,16.5 12,21.5 3,16.5 3,7.5"/><path d="M12 7v5.5"/><circle cx="12" cy="16.2" r="1.1" fill="currentColor"/><path d="M5.5 5.5l2.5 2.5M18.5 5.5L16 8M5.5 18.5L8 16M18.5 18.5L16 16" stroke-width="1.2"/></svg>`,

  // Aspects (12-14px crisp occult/technical glyphs)
  anomaly: `<svg ${SVG_BASE}><polygon points="12,3 20,19 4,19"/><circle cx="12" cy="13.5" r="2.2"/></svg>`,
  personnel: `<svg ${SVG_BASE}><circle cx="12" cy="8" r="3.5"/><path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M12 14v6"/></svg>`,
  energy: `<svg ${SVG_BASE}><polygon points="12,2.5 18,12 12,21.5 6,12"/><circle cx="12" cy="12" r="2.2"/></svg>`,
  protocol: `<svg ${SVG_BASE}><path d="M12 3l7.5 3.5V12c0 4.8-3.2 7.8-7.5 9.5C7.7 19.8 4.5 16.8 4.5 12V6.5L12 3z"/><path d="M9 12h6M12 9v6"/></svg>`,
  ego: `<svg ${SVG_BASE}><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2z"/></svg>`,
  pouch: `<svg ${SVG_BASE}><rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M5 8h14"/><circle cx="12" cy="14" r="2.5"/></svg>`,
  clue: `<svg ${SVG_BASE}><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h6M9 14.5h6M9 18h3.5"/></svg>`,
  danger: `<svg ${SVG_BASE}><path d="M12 3l9 17H3z"/><path d="M12 10v4.5"/><circle cx="12" cy="17" r="0.9" fill="currentColor"/></svg>`,
  suppression: `<svg ${SVG_BASE}><circle cx="12" cy="12" r="7.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  memetic: `<svg ${SVG_BASE}><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/><path d="M12 6v2M12 16v2"/></svg>`,
  fear: `<svg ${SVG_BASE}><circle cx="12" cy="12" r="8"/><path d="M8.5 9.5l2 2-2 2M15.5 9.5l-2 2 2 2M8.5 16c1.5-1.4 5.5-1.4 7 0"/></svg>`,
  archive: `<svg ${SVG_BASE}><path d="M4 6h16v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V6z"/><path d="M3 3.5h18v2.5H3z"/><path d="M9.5 11h5"/></svg>`,

  // Protocols & Tools
  sra: `<svg ${SVG_BASE}><circle cx="12" cy="5.5" r="2"/><path d="M12 7.5V20M7 11h10M5.5 15.5c1.5 3 4 4.5 6.5 4.5s5-1.5 6.5-4.5"/></svg>`,
  mirror: `<svg ${SVG_BASE}><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>`,
  faraday: `<svg ${SVG_BASE}><rect x="4" y="4" width="16" height="16" rx="1"/><path d="M9 4v16M15 4v16M4 9h16M4 15h16"/></svg>`,
  amnestics: `<svg ${SVG_BASE}><path d="M9.5 3h5M10.5 3v4.5L6.5 18a2 2 0 0 0 1.8 2.8h7.4a2 2 0 0 0 1.8-2.8L13.5 7.5V3"/><path d="M8.5 14.5h7"/></svg>`,
  mnestics: `<svg ${SVG_BASE}><path d="M9 3h6M10 3v3.5L6 13.5a6.2 6.2 0 0 0 12 0L14 6.5V3"/><path d="M7.5 13.5s1.8-2.5 4.5-2.5 4.5 2.5 4.5 2.5-1.8 2.5-4.5 2.5-4.5-2.5-4.5-2.5z"/><circle cx="12" cy="13.5" r="1.2" fill="currentColor"/></svg>`,

  // Weather Icons
  clear: `<svg ${SVG_BASE}><circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/></svg>`,
  dusk: `<svg ${SVG_BASE}><path d="M18 14.5A7.5 7.5 0 0 1 9.5 6a7.5 7.5 0 1 0 8.5 8.5z"/></svg>`,
  rain: `<svg ${SVG_BASE}><path d="M6.5 13.5a4 4 0 0 1 .6-7.9A5.5 5.5 0 0 1 17.8 7a3.5 3.5 0 0 1-.3 6.5H6.5z"/><path d="M8.5 16.5l-1 3.5M12.5 16.5l-1 3.5M16.5 16.5l-1 3.5"/></svg>`,
  aurora: `<svg ${SVG_BASE}><path d="M3 16c3-6 5-10 9-10s4 8 9 2"/><path d="M3 20c3-4 6-7 9-7s5 5 9 0" stroke-dasharray="2 2"/></svg>`,
  embers: `<svg ${SVG_BASE}><path d="M12 3c2.5 3.5 5 6.2 5 10a5 5 0 0 1-10 0c0-2.5 1.3-4.6 2.5-6.5.5 1.5 1.5 2 2.5 2-.5-2 0-4 0-5.5z"/></svg>`,

  // HUD / Utility Icons
  pause: `<svg ${SVG_BASE}><rect x="6" y="5" width="4" height="14" rx="0.8"/><rect x="14" y="5" width="4" height="14" rx="0.8"/></svg>`,
  play: `<svg ${SVG_BASE}><polygon points="7,5 19,12 7,19"/></svg>`,
  fast: `<svg ${SVG_BASE}><polygon points="4,5 12,12 4,19"/><polygon points="12,5 20,12 12,19"/></svg>`,
  center: `<svg ${SVG_BASE}><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>`,
  magnet: `<svg ${SVG_BASE}><path d="M6 5v7a6 6 0 0 0 12 0V5"/><path d="M4.5 5h4v4h-4zM15.5 5h4v4h-4z"/></svg>`,
  split: `<svg ${SVG_BASE}><path d="M16 4h4v4M14 10l6-6M8 4H4v4M10 10L4 4M12 20v-7"/></svg>`,
  check: `<svg ${SVG_BASE}><polyline points="5,12.5 10,17.5 19,7"/></svg>`,
  close: `<svg ${SVG_BASE}><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  tidy: `<svg ${SVG_BASE}><rect x="3.5" y="4" width="7" height="7" rx="1"/><rect x="13.5" y="4" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="7" height="6.5" rx="1"/></svg>`,
  reset: `<svg ${SVG_BASE}><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/></svg>`,
  door: `<svg ${SVG_BASE}><rect x="5" y="3" width="14" height="18" rx="1"/><path d="M12 3v18"/><circle cx="9.5" cy="12" r="0.9" fill="currentColor"/><circle cx="14.5" cy="12" r="0.9" fill="currentColor"/></svg>`,
  lock: `<svg ${SVG_BASE}><rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>`,
  unlock: `<svg ${SVG_BASE}><rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.6"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>`,
  elevator: `<svg ${SVG_BASE}><rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9.5 10l2.5-3 2.5 3M9.5 14l2.5 3 2.5-3"/></svg>`,
  bulkhead: `<svg ${SVG_BASE}><rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 9h16M4 15h16M9 3v18M15 3v18" stroke-width="1.2"/></svg>`,
  wrench: `<svg ${SVG_BASE}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.8-2.8 2.2-2.6z"/></svg>`,
  upgrade: `<svg ${SVG_BASE}><path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/><path d="M6 20h12"/></svg>`,
  rest: `<svg ${SVG_BASE}><path d="M4 12h4l2-4 3 8 2-4h5"/></svg>`,
  dispatch: `<svg ${SVG_BASE}><path d="M5 12h12M13 6l6 6-6 6"/></svg>`,
};

export function sigil(name, cls = 'sigil-ico') {
  const raw = SIGILS[name] || SIGILS.anomaly;
  return `<span class="${cls}">${raw}</span>`;
}
