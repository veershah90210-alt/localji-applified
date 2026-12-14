import React, { useEffect, useRef } from 'react';
import { View, Text, Image, Animated, Easing, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLoginContext } from '../context/login_context';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { typography, spacing } from '../Utils/typography';

const SplashScreen = props => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  const { restoreSession } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    let cancelled = false;
    const start = Date.now();
    restoreSession().then(user => {
      if (cancelled) return;
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 260 - elapsed);
      setTimeout(() => {
        if (cancelled) return;
        if (user) {
          props.navigation.replace('MainTab');
        } else {
          props.navigation.replace('WelcomeScreen');
        }
      }, remaining);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <Animated.View
        style={[
          styles.logoWrap,
          { opacity: fadeAnim, transform: [{ translateY }] },
        ]}>
        <Image
          source={require('../assets/images/logo.png')}
          style={styles.logoImg}
          resizeMode="contain"
        />
        <Text style={[styles.tagline, { color: t.gold }]}>
          NEIGHBORHOOD DEALS &amp; DIGITAL COUPONS
        </Text>
      </Animated.View>
    </LinearGradient>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoWrap: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  logoImg: {
    width: 170,
    height: 110,
    marginBottom: spacing.md,
  },
  brand: {
    ...typography.display,
    fontSize: 32,
    letterSpacing: 5,
  },
  tagline: {
    ...typography.label,
    marginTop: spacing.sm,
  },
});
