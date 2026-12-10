export const colors = {
  primary: '#8B1E2D',
  primarySoft: '#FBE9EC',
  navy: '#1F2A44',
  text: '#1F2937',
  muted: '#6B7280',
  border: '#E5E7EB',
  bg: '#F6F7F9',
  card: '#FFFFFF',
  ok: '#15803D',
  okSoft: '#DCFCE7',
  warn: '#B45309',
  warnSoft: '#FEF3C7',
  bad: '#B91C1C',
  badSoft: '#FEE2E2',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
};

export const tone = {
  ok: { fg: colors.ok, bg: colors.okSoft },
  warn: { fg: colors.warn, bg: colors.warnSoft },
  bad: { fg: colors.bad, bg: colors.badSoft },
  info: { fg: colors.info, bg: colors.infoSoft },
  muted: { fg: colors.muted, bg: '#F3F4F6' },
};

// Ritme jarak 4/8 dp dan radius (ui-ux-pro-max: "8dp spacing rhythm", tingkatan 16/24/32).
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 };

// Warna risiko KotaSiaga. Di peta selalu disertai legenda berteks, di daftar disertai ikon dan label
// (ui-ux-pro-max: jangan menyampaikan informasi hanya lewat warna).
export const riskColor = { safe: colors.ok, caution: colors.warn, danger: colors.bad, unknown: colors.muted };
export const riskIcon = { safe: 'shield-checkmark', caution: 'warning', danger: 'alert-circle', unknown: 'help-circle' };
