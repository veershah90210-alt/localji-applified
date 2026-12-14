import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Animated,
  Linking,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from '../Component/ScalePressable';

const LocationPermissionScreen = () => {
  const { location_status, gps_loading, DetectAndPinpointCity } = useBasicContext();
  const isChecking = location_status === 'checking' || gps_loading;
  const isGpsError = location_status === 'gps_error';

  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.55,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1400,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseScale, pulseOpacity]);

  return (
    <LinearGradient colors={['#FFF8F2', '#FFFFFF', '#FFF4EB']} style={styles.container}>
      <StatusBar backgroundColor="#FFF8F2" barStyle="dark-content" />

      <View style={styles.card}>
        <View style={styles.radarWrap}>
          <Animated.View
            style={[
              styles.radarRing,
              {
                opacity: pulseOpacity,
                transform: [{ scale: pulseScale }],
              },
            ]}
          />
          <View style={styles.iconCircle}>
            <Ionicons
              name={isGpsError ? 'navigate' : 'location'}
              size={34}
              color="#FFFFFF"
            />
          </View>
        </View>

        <Text style={styles.eyebrow}>
          {isChecking ? 'ONE-TIME SETUP' : 'HYPERLOCAL DISCOVERY'}
        </Text>

        <Text style={styles.title}>
          {isChecking
            ? 'Pinpointing Your Area...'
            : isGpsError
            ? 'Turn On Device GPS'
            : 'Enable Location Access'}
        </Text>

        <Text style={styles.subtitle}>
          {isChecking
            ? 'Finding your city and unlocking neighborhood deals around you.'
            : isGpsError
            ? 'Location permission is enabled, but GPS is currently unavailable. Turn on device Location and tap Retry.'
            : 'Localji uses your location to detect your city and show exact distances to nearby stores & offers.'}
        </Text>

        {!isChecking ? (
          <View style={styles.perksWrap}>
            {[
              { icon: 'pricetag-outline', text: 'Deals curated for your city' },
              { icon: 'walk-outline', text: 'Exact distance to every store' },
            ].map(item => (
              <View key={item.text} style={styles.perkRow}>
                <View style={styles.perkIcon}>
                  <Ionicons name={item.icon} size={14} color="#FF6200" />
                </View>
                <Text style={styles.perkText}>{item.text}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {isChecking ? (
          <View style={styles.checkingPill}>
            <Ionicons name="radio-outline" size={16} color="#FF6200" />
            <Text style={styles.checkingText}>Detecting GPS coordinates...</Text>
          </View>
        ) : (
          <View style={styles.actions}>
            <ScalePressable
              haptic
              scaleTo={0.97}
              style={styles.primaryBtn}
              onPress={() => DetectAndPinpointCity(true)}>
              <Ionicons name="locate" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {isGpsError ? 'Retry Location Detection' : 'Allow Location Access'}
              </Text>
            </ScalePressable>

            <ScalePressable
              scaleTo={0.97}
              style={styles.secondaryBtn}
              onPress={() => Linking.openSettings()}>
              <Ionicons name="settings-outline" size={16} color="#FF6200" />
              <Text style={styles.secondaryBtnText}>Open App Settings</Text>
            </ScalePressable>
          </View>
        )}
      </View>
    </LinearGradient>
  );
};

export default LocationPermissionScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFE5D3',
    shadowColor: '#FF6200',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  radarWrap: {
    width: 104,
    height: 104,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  radarRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 98, 0, 0.22)',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FF6200',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF6200',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#FF6200',
    marginBottom: 6,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#14151A',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 18,
  },
  perksWrap: {
    width: '100%',
    backgroundColor: '#FFF9F5',
    borderRadius: 14,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: '#FFE8D9',
    marginBottom: 20,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  perkIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: '#FFEFE4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  perkText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#374151',
  },
  checkingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF5EE',
    borderWidth: 1,
    borderColor: '#FFE0C8',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  checkingText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF6200',
  },
  actions: {
    width: '100%',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF6200',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    shadowColor: '#FF6200',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFF5EE',
    borderWidth: 1,
    borderColor: '#FFE0C8',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  secondaryBtnText: {
    color: '#FF6200',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
