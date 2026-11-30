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
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warn: string;
  warnSoft: string;
  accent: string;
  accentSoft: string;
  overlay: string;
  shadow: string;
};

export const lightColors: Colors = {
  bg: '#F2F6FB',
  card: '#FFFFFF',
  cardAlt: '#E9F0F9',
  ink: '#12213A',
  muted: '#5B6B85',
  border: '#DDE6F2',
  primary: '#0F4C81',
  primarySoft: '#E1ECF9',
  onPrimary: '#FFFFFF',
  success: '#12805C',
  successSoft: '#DFF3EA',
  danger: '#C0392B',
  dangerSoft: '#FBE6E3',
  warn: '#B26A00',
  warnSoft: '#FCEFD8',
  accent: '#B87407',
  accentSoft: '#FBEFD8',
  overlay: 'rgba(8, 20, 36, 0.55)',
  shadow: '#123A63',
};

export const darkColors: Colors = {
  bg: '#0C1622',
  card: '#152232',
  cardAlt: '#1D2C3F',
  ink: '#F3F7FD',
  muted: '#9FB0C7',
  border: '#26384D',
  primary: '#4C93FF',
  primarySoft: '#1B2F49',
  onPrimary: '#04121F',
  success: '#3DDC97',
  successSoft: '#12332A',
  danger: '#FF7A6B',
  dangerSoft: '#3A1C1C',
  warn: '#FFC15E',
  warnSoft: '#3A2C14',
  accent: '#FFC15E',
  accentSoft: '#3A2C14',
  overlay: 'rgba(0, 0, 0, 0.62)',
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
