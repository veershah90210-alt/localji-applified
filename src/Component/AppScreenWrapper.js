import React from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import liquidGlassTheme from '../theme/liquidGlassTheme';

const AppScreenWrapper = ({ children, style, edges = [] }) => {
  return (
    <LinearGradient colors={liquidGlassTheme.gradient} style={[styles.container, style]}>
      <StatusBar
        backgroundColor={liquidGlassTheme.colors.backgroundTop}
        barStyle={liquidGlassTheme.statusBar}
      />
      {edges.length > 0 ? (
        <SafeAreaView style={styles.container} edges={edges}>
          {children}
        </SafeAreaView>
      ) : (
        children
      )}
    </LinearGradient>
  );
};

export default AppScreenWrapper;

const styles = StyleSheet.create({
  container: { flex: 1 },
});
