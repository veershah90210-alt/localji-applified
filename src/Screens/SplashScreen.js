import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLoginContext } from '../context/login_context';
import colors from '../Utils/colors';

const SplashScreen = props => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const { restoreSession } = useLoginContext();

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(async () => {
      const user = await restoreSession();
      if (user) {
        props.navigation.replace('MainTab');
      } else {
        props.navigation.replace('LoginScreen');
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <LinearGradient colors={colors.gradient} style={styles.container}>
      <StatusBar backgroundColor={colors.themecolor} barStyle="light-content" />
      <Animated.View
        style={[
          styles.logoWrap,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}>
        <View style={styles.iconCircle}>
          <Ionicons name="pricetags" size={44} color={colors.themecolor} />
        </View>
        <Text style={styles.brand}>LOCALJI</Text>
        <Text style={styles.tagline}>HYPERLOCAL DEALS & DIGITAL COUPONS</Text>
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
  },
  iconCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  brand: {
    color: colors.white,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 6,
  },
  tagline: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 8,
  },
});
