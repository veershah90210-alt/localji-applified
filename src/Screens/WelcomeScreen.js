import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Animated,
  Easing,
  PanResponder,
  Dimensions,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {
  Defs,
  RadialGradient,
  LinearGradient as SvgLinearGradient,
  Stop,
  Ellipse,
  Path,
  Circle,
} from 'react-native-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const ROTATING_PHRASES = [
  'right around the corner.',
  'redeemed in one scan.',
  'crafted for local love.',
  'zero paper, pure savings.',
];

const FLOATING_ROWS = [
  [
    { id: '1', icon: 'cafe-outline', label: '25% OFF Cafes', delay: 0, tilt: '-2deg' },
    { id: '2', icon: 'location-outline', label: 'Nearby Gems', delay: 350, tilt: '2deg' },
  ],
  [
    { id: '3', icon: 'pizza-outline', label: 'Wood-Fired Dining', delay: 700, tilt: '1.5deg' },
    { id: '4', icon: 'qr-code-outline', label: 'Instant QR', delay: 200, tilt: '-1.5deg' },
  ],
  [
    { id: '5', icon: 'sparkles-outline', label: 'Salon & Wellness', delay: 500, tilt: '-1.5deg' },
    { id: '6', icon: 'shield-checkmark-outline', label: 'Verified Stores', delay: 850, tilt: '2deg' },
  ],
];

const FloatingPill = ({ item, dragProgress }) => {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2400 + item.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2400 + item.delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim, item.delay]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });

  const dragScale = dragProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.04],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.floatingPill,
        {
          transform: [
            { translateY },
            { scale: dragScale },
            { rotate: item.tilt },
          ],
        },
      ]}>
      <View style={styles.pillIconDot}>
        <Ionicons name={item.icon} size={14} color="#FF6200" />
      </View>
      <Text style={styles.pillText} numberOfLines={1}>
        {item.label}
      </Text>
    </Animated.View>
  );
};

const WelcomeScreen = props => {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const phraseOpacity = useRef(new Animated.Value(1)).current;
  const phraseSlide = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    shimmer.start();
    return () => shimmer.stop();
  }, [shimmerAnim]);

  useEffect(() => {
    const interval = setInterval(() => {
      Animated.parallel([
        Animated.timing(phraseOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(phraseSlide, {
          toValue: -6,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setPhraseIndex(prev => (prev + 1) % ROTATING_PHRASES.length);
        phraseSlide.setValue(8);
        Animated.parallel([
          Animated.timing(phraseOpacity, {
            toValue: 1,
            duration: 320,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(phraseSlide, {
            toValue: 0,
            duration: 320,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
    }, 2800);
    return () => clearInterval(interval);
  }, [phraseOpacity, phraseSlide]);

  const handleGetStarted = () => {
    Animated.timing(dragY, {
      toValue: -SCREEN_H * 0.48,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      props.navigation.replace('LoginScreen');
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_evt, gesture) => Math.abs(gesture.dy) > 6,
      onPanResponderMove: (_evt, gesture) => {
        const clamped = Math.max(-SCREEN_H * 0.48, Math.min(20, gesture.dy));
        dragY.setValue(clamped);
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dy < -70 || gesture.vy < -0.55) {
          handleGetStarted();
        } else {
          Animated.spring(dragY, {
            toValue: 0,
            tension: 75,
            friction: 10,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  const dragProgress = dragY.interpolate({
    inputRange: [-SCREEN_H * 0.48, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const contentFade = dragY.interpolate({
    inputRange: [-SCREEN_H * 0.3, 0],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const contentLift = dragY.interpolate({
    inputRange: [-SCREEN_H * 0.48, 0],
    outputRange: [-36, 0],
    extrapolate: 'clamp',
  });

  const domeScale = dragY.interpolate({
    inputRange: [-SCREEN_H * 0.48, 0, 20],
    outputRange: [1.08, 1, 1.02],
    extrapolate: 'clamp',
  });

  const domeTranslateY = dragY.interpolate({
    inputRange: [-SCREEN_H * 0.48, 0, 20],
    outputRange: [-SCREEN_H * 0.42, 0, 8],
    extrapolate: 'clamp',
  });

  const transitionOverlayOpacity = dragY.interpolate({
    inputRange: [-SCREEN_H * 0.48, -SCREEN_H * 0.18, 0],
    outputRange: [1, 0.35, 0],
    extrapolate: 'clamp',
  });

  const glowScale = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  const domeWidth = SCREEN_W * 1.18;
  const domeHeight = Math.min(260, Math.round(SCREEN_H * 0.31));

  return (
    <LinearGradient
      colors={['#FFFFFF', '#FFFBF6', '#FFF5EB']}
      style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      {/* Dedicated Top Brand & Headline Zone */}
      <Animated.View
        style={[
          styles.topSection,
          { opacity: contentFade, transform: [{ translateY: contentLift }] },
        ]}>
        <Image
          source={require('../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text
          style={styles.headline}
          numberOfLines={1}
          adjustsFontSizeToFit>
          Neighborhood deals,
        </Text>
        <View style={styles.rotatingBox}>
          <Animated.Text
            style={[
              styles.rotatingPhrase,
              {
                opacity: phraseOpacity,
                transform: [{ translateY: phraseSlide }],
              },
            ]}
            numberOfLines={2}
            adjustsFontSizeToFit>
            {ROTATING_PHRASES[phraseIndex]}
          </Animated.Text>
        </View>
        <Text style={styles.subheadline} numberOfLines={3}>
          Discover hyperlocal offers, collect digital coupons, and redeem in-store with a single QR scan.
        </Text>
      </Animated.View>

      {/* Dedicated Non-Overlapping Floating Plume Zone */}
      <Animated.View
        style={[
          styles.plumeZone,
          { opacity: contentFade, transform: [{ translateY: contentLift }] },
        ]}
        pointerEvents="none">
        {FLOATING_ROWS.map((row, idx) => (
          <View
            key={`row-${idx}`}
            style={[styles.plumeRow, idx === 1 && styles.plumeRowOffset]}>
            {row.map(item => (
              <FloatingPill key={item.id} item={item} dragProgress={dragProgress} />
            ))}
          </View>
        ))}
      </Animated.View>

      {/* Soft Radial Tangerine/Amber Glow behind the Glass Dome */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowWrap,
          { transform: [{ scale: glowScale }] },
        ]}>
        <Svg width={SCREEN_W} height={SCREEN_H * 0.42}>
          <Defs>
            <RadialGradient id="warmGlow" cx="50%" cy="62%" rx="52%" ry="50%">
              <Stop offset="0%" stopColor="#FF6B00" stopOpacity="0.24" />
              <Stop offset="55%" stopColor="#FF9E44" stopOpacity="0.12" />
              <Stop offset="100%" stopColor="#FFF5EB" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse
            cx={SCREEN_W / 2}
            cy={SCREEN_H * 0.24}
            rx={SCREEN_W * 0.52}
            ry={SCREEN_H * 0.21}
            fill="url(#warmGlow)"
          />
        </Svg>
      </Animated.View>

      {/* Dedicated Lower Liquid-Glass Dome & CTA Zone */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.domeContainer,
          {
            transform: [{ translateY: domeTranslateY }, { scale: domeScale }],
          },
        ]}>
        <Svg
          width={domeWidth}
          height={domeHeight}
          viewBox={`0 0 ${domeWidth} ${domeHeight}`}
          style={styles.domeSvg}>
          <Defs>
            <SvgLinearGradient id="glassBody" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
              <Stop offset="45%" stopColor="#FFE8D1" stopOpacity="0.80" />
              <Stop offset="100%" stopColor="#FFD2A6" stopOpacity="0.88" />
            </SvgLinearGradient>
            <SvgLinearGradient id="causticRim" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#FF7A00" stopOpacity="0.65" />
              <Stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <Stop offset="68%" stopColor="#FFB800" stopOpacity="0.72" />
              <Stop offset="100%" stopColor="#FFE4C4" stopOpacity="0.80" />
            </SvgLinearGradient>
          </Defs>

          <Path
            d={`M 0 ${domeHeight} L 0 ${domeHeight * 0.40} Q ${domeWidth / 2} -${domeHeight * 0.10} ${domeWidth} ${domeHeight * 0.40} L ${domeWidth} ${domeHeight} Z`}
            fill="url(#glassBody)"
          />
          <Path
            d={`M 0 ${domeHeight * 0.40} Q ${domeWidth / 2} -${domeHeight * 0.10} ${domeWidth} ${domeHeight * 0.40}`}
            fill="none"
            stroke="url(#causticRim)"
            strokeWidth={3.5}
          />
          <Circle
            cx={domeWidth * 0.34}
            cy={domeHeight * 0.34}
            r={34}
            fill="#FFFFFF"
            fillOpacity={0.35}
          />
        </Svg>

        <View style={styles.domeContent}>
          <View style={styles.dragHandle} />
          <Text style={styles.dragHint}>Swipe up or tap to continue</Text>

          <TouchableOpacity
            activeOpacity={0.86}
            style={styles.ctaPill}
            onPress={handleGetStarted}>
            <Text style={styles.ctaText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.secondaryLink}
            onPress={() => props.navigation.navigate('RegisterScreen')}>
            <Text style={styles.secondaryText}>
              New to Localji? <Text style={styles.secondaryBold}>Create Account</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
      {/* Seamless Transition Backdrop Veil */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFillObject,
          styles.transitionVeil,
          { opacity: transitionOverlayOpacity },
        ]}
      />
    </LinearGradient>
  );
};

export default WelcomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topSection: {
    paddingTop: 48,
    paddingHorizontal: 24,
    zIndex: 5,
  },
  logo: {
    width: 88,
    height: 58,
    marginBottom: 12,
  },
  headline: {
    fontSize: 30,
    fontWeight: '900',
    color: '#1A1512',
    letterSpacing: -0.7,
    lineHeight: 36,
  },
  rotatingBox: {
    minHeight: 42,
    justifyContent: 'center',
    marginTop: 2,
  },
  rotatingPhrase: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FF6200',
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  subheadline: {
    fontSize: 14,
    color: '#6E6259',
    lineHeight: 20,
    marginTop: 8,
  },
  plumeZone: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 14,
    zIndex: 3,
  },
  plumeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  plumeRowOffset: {
    paddingHorizontal: 10,
  },
  floatingPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 20,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 3,
  },
  pillIconDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 98, 0, 0.10)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1512',
  },
  glowWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  domeContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 6,
  },
  domeSvg: {
    position: 'absolute',
    bottom: 0,
  },
  domeContent: {
    width: '100%',
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 28,
    alignItems: 'center',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 107, 0, 0.35)',
    marginBottom: 8,
  },
  dragHint: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6E6259',
    letterSpacing: 0.3,
    marginBottom: 12,
  },
  ctaPill: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF6200',
    paddingVertical: 15,
    borderRadius: 28,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 5,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  secondaryLink: {
    marginTop: 12,
    paddingVertical: 4,
  },
  secondaryText: {
    fontSize: 13,
    color: '#6E6259',
  },
  secondaryBold: {
    color: '#FF6200',
    fontWeight: '800',
  },
  transitionVeil: {
    backgroundColor: '#FFFBF6',
    zIndex: 20,
  },
});
