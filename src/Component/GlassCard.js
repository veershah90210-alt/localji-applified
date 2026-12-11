import React from 'react';
import { View, StyleSheet } from 'react-native';
import liquidGlassTheme from '../theme/liquidGlassTheme';

const GlassCard = ({ children, style, peach = false }) => {
  const c = liquidGlassTheme.colors;
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: peach ? c.surfacePeach : c.surface,
          borderColor: c.border,
        },
        liquidGlassTheme.shadow,
        style,
      ]}>
      {children}
    </View>
  );
};

export default GlassCard;

const styles = StyleSheet.create({
  card: {
    borderRadius: liquidGlassTheme.radii.lg,
    borderWidth: 1,
    padding: liquidGlassTheme.spacing.md,
  },
});
