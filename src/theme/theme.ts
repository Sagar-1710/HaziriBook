export type Colors = {
  bg: string;
  card: string;
  cardAlt: string;
  ink: string;
  muted: string;
  border: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  heroBg: string;
  heroInk: string;
  heroMuted: string;
  heroBorder: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warn: string;
  warnSoft: string;
  accent: string;
  accentInk: string;
  accentDeep: string;
  accentSoft: string;
  overlay: string;
  shadow: string;
};

/**
 * Site Amber & Charcoal palette matched to the #FAC004 hard-hat app icon:
 * warm ledger paper in light mode, matte charcoal in dark mode.
 */
export const lightColors: Colors = {
  bg: '#F6F3EC',
  card: '#FFFFFF',
  cardAlt: '#EFEAE0',
  ink: '#18191C',
  muted: '#656158',
  border: '#E3DDD0',
  primary: '#1D1E22',
  primarySoft: '#FFF3C4',
  onPrimary: '#FFFFFF',
  heroBg: '#1D1E22',
  heroInk: '#FAF8F3',
  heroMuted: 'rgba(250, 248, 243, 0.72)',
  heroBorder: '#2D3036',
  success: '#147A53',
  successSoft: '#E2F3EB',
  danger: '#C63B2B',
  dangerSoft: '#FCE9E6',
  warn: '#B86E00',
  warnSoft: '#FDF0D5',
  accent: '#FAC004',
  accentInk: '#18191C',
  accentDeep: '#A66D00',
  accentSoft: '#FFF3C4',
  overlay: 'rgba(18, 18, 20, 0.56)',
  shadow: '#1A1812',
};

export const darkColors: Colors = {
  bg: '#111215',
  card: '#1B1D22',
  cardAlt: '#24272E',
  ink: '#F5F3EE',
  muted: '#A39E93',
  border: '#2D3038',
  primary: '#FAC004',
  primarySoft: 'rgba(250, 192, 4, 0.16)',
  onPrimary: '#18191C',
  heroBg: '#1B1D22',
  heroInk: '#F5F3EE',
  heroMuted: 'rgba(245, 243, 238, 0.7)',
  heroBorder: '#32353E',
  success: '#3DD694',
  successSoft: 'rgba(61, 214, 148, 0.14)',
  danger: '#FF7869',
  dangerSoft: 'rgba(255, 120, 105, 0.15)',
  warn: '#FAC004',
  warnSoft: 'rgba(250, 192, 4, 0.16)',
  accent: '#FAC004',
  accentInk: '#18191C',
  accentDeep: '#FAC004',
  accentSoft: 'rgba(250, 192, 4, 0.16)',
  overlay: 'rgba(0, 0, 0, 0.68)',
  shadow: '#000000',
};

/** Big, readable type — the app is used outdoors by non-technical users. */
export const type = {
  h1: 30,
  h2: 24,
  h3: 20,
  body: 18,
  small: 15,
  tiny: 13,
};

export const radius = {
  card: 20,
  button: 14,
  sheet: 26,
  pill: 999,
};
