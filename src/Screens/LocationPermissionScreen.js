import React from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  Linking,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from '../Component/ScalePressable';
import LocaljiLogo from '../Component/LocaljiLogo';
import LocaljiIcon from '../Component/LocaljiIcon';
import { fonts } from '../Utils/typography';

const LocationPermissionScreen = () => {
  const { location_status, gps_loading, DetectAndPinpointCity, theme } = useBasicContext();
  const t = theme || require('../Utils/colors').default;
  const insets = useSafeAreaInsets();
  const isChecking = location_status === 'checking' || gps_loading;
  const isGpsError = location_status === 'gps_error';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: t.background,
          paddingTop: insets.top + 14,
          paddingBottom: Math.max(insets.bottom, 16) + 8,
        },
      ]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />

      <View style={styles.topBrand}>
        <LocaljiLogo size={42} showWordmark color={t.gold} />
      </View>

      <View style={styles.centerBlock}>
        <View style={[styles.iconCircle, { backgroundColor: t.goldFaint, borderColor: t.border }]}>
          <LocaljiIcon
            name={isGpsError ? 'directions' : 'location'}
            size={36}
          />
        </View>

        <Text style={[styles.title, { color: t.textWhite }]}>
          {isChecking
            ? 'Locating your area...'
            : isGpsError
            ? 'Turn on device GPS'
            : 'Set your location'}
        </Text>

        <Text style={styles.subtitle}>
          {isChecking
            ? 'Loading nearby stores and live offers for your city.'
            : isGpsError
            ? 'Location services appear to be off. Enable GPS in phone settings and tap Retry.'
            : 'Allow location access to see exact distances to nearby stores and in-store deals.'}
        </Text>

        {isChecking ? (
          <ActivityIndicator size="large" color="#FF6200" style={styles.loader} />
        ) : null}
      </View>

      {!isChecking ? (
        <View style={styles.bottomActions}>
          <ScalePressable
            haptic
            scaleTo={0.97}
            style={styles.primaryBtn}
            onPress={() => DetectAndPinpointCity(true)}>
            <Text style={styles.primaryBtnText}>
              {isGpsError ? 'Retry GPS' : 'Enable Location'}
            </Text>
          </ScalePressable>

          <ScalePressable
            scaleTo={0.97}
            style={styles.settingsBtn}
            onPress={() => Linking.openSettings()}>
            <Text style={styles.settingsBtnText}>Open Phone Settings</Text>
          </ScalePressable>
        </View>
      ) : (
        <View style={styles.bottomSpacer} />
      )}
    </View>
  );
};

export default LocationPermissionScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  topBrand: {
    alignItems: 'flex-start',
  },
  logo: {
    width: 48,
    height: 36,
  },
  centerBlock: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#FFF5EE',
    borderWidth: 1,
    borderColor: '#FFE0C8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 23,
    fontWeight: '900',
    color: '#14151A',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: '#6B7280',
    textAlign: 'center',
  },
  loader: {
    marginTop: 24,
  },
  bottomActions: {
    gap: 12,
  },
  bottomSpacer: {
    height: 96,
  },
  primaryBtn: {
    backgroundColor: '#FC8019',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  settingsBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsBtnText: {
    color: '#FC8019',
    fontSize: 14,
    fontWeight: '700',
  },
});
