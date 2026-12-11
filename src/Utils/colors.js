import liquidGlassTheme from '../theme/liquidGlassTheme';

const c = liquidGlassTheme.colors;

export const appTheme = {
  mode: liquidGlassTheme.mode,
  statusBar: liquidGlassTheme.statusBar,
  themecolor: c.backgroundTop,
  themecolor1: c.primary,
  background: c.background,
  surface: c.surface,
  surfaceLight: c.surfacePeach,
  gold: c.primary,
  goldLight: c.amber,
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
  textMuted: c.textMuted,
  textSecondary: c.textSecondary,
  black: '#000000',
  border: c.border,
  overlay: c.overlay,
  gradient: liquidGlassTheme.gradient,
};

export const getThemeColors = () => appTheme;

export default appTheme;
