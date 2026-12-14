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
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from '../Component/ScalePressable';

const LocationPermissionScreen = () => {
  const { location_status, gps_loading, DetectAndPinpointCity } = useBasicContext();
  const isChecking = location_status === 'checking' || gps_loading;
  const isGpsError = location_status === 'gps_error';

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <View style={styles.topBrand}>
        <Image
          source={require('../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <View style={styles.centerBlock}>
        <View style={styles.iconCircle}>
          <Ionicons
            name={isGpsError ? 'navigate-outline' : 'location'}
            size={36}
            color="#FF6200"
          />
        </View>

        <Text style={styles.title}>
          {isChecking
            ? 'Finding your location...'
            : isGpsError
            ? 'Turn on device Location'
            : "What's your location?"}
        </Text>

        <Text style={styles.subtitle}>
          {isChecking
            ? 'Getting nearby stores and deals ready for you.'
            : isGpsError
            ? 'Your GPS appears to be off. Enable Location on your phone and tap Retry.'
            : 'Allow location access so we can detect your city and show exact distances to local stores.'}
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
              {isGpsError ? 'Retry' : 'Allow Location Access'}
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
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
    fontSize: 22,
    fontWeight: '800',
    color: '#14151A',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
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
    backgroundColor: '#FF6200',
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
    color: '#FF6200',
    fontSize: 14,
    fontWeight: '700',
  },
});
