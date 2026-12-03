export const ANOMALY_PALETTES = {
  gramophone: { body: '#c9973b', accent: '#6298e8' },
  clockwork: { body: '#b5842e', accent: '#f2e0a2' },
  waxseraph: { body: '#f5ebd6', accent: '#eb6938' },
  mimic: { body: '#b5322e', accent: '#f09494' },
  redshoes: { body: '#cf2a37', accent: '#f7b9c4' },
  stairwell: { body: '#231d2d', accent: '#e5e0f5' },
  phonebooth: { body: '#247872', accent: '#80eee4' },
  cabinet: { body: '#52687a', accent: '#8adbd4' },
  ragdoll: { body: '#c8724e', accent: '#f5d2a8' },
  statue: { body: '#b6ac99', accent: '#b5322e' },
  wirewight: { body: '#3e7f84', accent: '#d5f0e8' },
  inkmoth: { body: '#4a3c58', accent: '#e4d6eb' },
  saintbell: { body: '#b78a3d', accent: '#f0d89a' },
  nullorchard: { body: '#4f6e65', accent: '#a3e0cf' },
  reddocket: { body: '#d6c9ae', accent: '#b53432' },
  cindersaint: { body: '#6b3629', accent: '#f0b65c' },
};

export function getAnomalyPalette(sprite) {
  return ANOMALY_PALETTES[sprite] || ANOMALY_PALETTES.statue;
}
