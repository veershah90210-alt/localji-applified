import { Platform } from 'react-native';

export const fonts = {
  display: Platform.select({
    ios: 'Arial Rounded MT Bold',
    android: 'sans-serif-medium',
    default: 'sans-serif-medium',
  }),
  heading: Platform.select({
    ios: 'Arial Rounded MT Bold',
    android: 'sans-serif-medium',
    default: 'sans-serif-medium',
  }),
  medium: Platform.select({
    ios: 'Avenir Next',
    android: 'sans-serif-medium',
    default: 'sans-serif-medium',
  }),
  body: Platform.select({
    ios: 'Avenir Next',
    android: 'sans-serif',
    default: 'sans-serif',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const typography = {
  display: {
    fontFamily: fonts.display,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  label: {
    fontFamily: fonts.heading,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  caption: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
};
