import React, { useEffect, useRef } from 'react';
import { View, Text, Image, Animated, Easing, StatusBar, StyleSheet } from 'react-native';
import { useLoginContext } from '../context/login_context';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { typography, spacing, fonts } from '../Utils/typography';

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
    <View style={[styles.container, { backgroundColor: '#FFFFFF' }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle="dark-content" />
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
        <Text style={styles.tagline}>
          LOCAL DEALS • IN-STORE SAVINGS
        </Text>
      </Animated.View>
    </View>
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
    width: 164,
    height: 104,
    marginBottom: spacing.md,
  },
  tagline: {
    fontFamily: fonts.heading,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: '#FC8019',
    textAlign: 'center',
  },
});
