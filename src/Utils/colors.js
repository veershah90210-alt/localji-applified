import liquidGlassTheme, { darkGlassTheme } from '../theme/liquidGlassTheme';

const buildTheme = t => {
  const c = t.colors;
  return {
    mode: t.mode,
    statusBar: t.statusBar,
    themecolor: c.backgroundTop,
    themecolor1: c.primary,
    background: c.background,
    surface: c.surface,
    surfaceLight: c.surfaceLight,
    surfacePeach: c.surfacePeach,
    surfaceMint: c.surfaceMint,
    surfaceSun: c.surfaceSun,
    surfaceLavender: c.surfaceLavender,
    surfaceRose: c.surfaceRose,
    surfaceSky: c.surfaceSky,
    gold: c.primary,
    primaryStrong: c.primaryStrong,
    goldLight: c.amber,
    coral: c.coral,
    violet: c.violet,
    teal: c.teal,
    goldMuted: c.primaryMuted,
    goldFaint: c.primaryFaint,
    onGold: c.onPrimary,
    success: c.success,
    danger: c.danger,
    dangerDark: c.dangerDark,
    warning: c.warning,
    info: c.info,
    white: '#FFFFFF',
    textWhite: c.textPrimary,
    textCharcoal: c.textCharcoal,
    textMuted: c.textMuted,
    textSecondary: c.textSecondary,
    black: '#1C1C1C',
    border: c.border,
    borderSubtle: c.borderSubtle,
    overlay: c.overlay,
    gradient: t.gradient,
  };
};

export const appTheme = buildTheme(liquidGlassTheme);
export const darkAppTheme = buildTheme(darkGlassTheme);

export const getThemeColors = mode => (mode === 'dark' ? darkAppTheme : appTheme);

export default appTheme;
