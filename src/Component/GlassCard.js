import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import liquidGlassTheme from '../theme/liquidGlassTheme';
import colors from '../Utils/colors';

const GlassCard = ({ children, style, peach = false }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: peach ? t.surfacePeach : t.surface,
          borderColor: t.border,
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
