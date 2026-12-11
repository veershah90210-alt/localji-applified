import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  StatusBar,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';

const LocationPermissionScreen = () => {
  const { location_status, gps_loading, DetectAndPinpointCity } = useBasicContext();
  const isChecking = location_status === 'checking' || gps_loading;
  const isGpsError = location_status === 'gps_error';

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons
            name={isGpsError ? 'navigate-outline' : 'location'}
            size={38}
            color="#FF6200"
          />
        </View>

        <Text style={styles.title}>
          {isChecking
            ? 'Detecting Your Location...'
            : isGpsError
            ? 'Turn On Device Location'
            : 'Location Access Required'}
        </Text>

        <Text style={styles.subtitle}>
          {isChecking
            ? 'Finding your city and nearby local stores.'
            : isGpsError
            ? 'We have permission, but your GPS signal is off or unavailable. Turn on device Location and tap Retry.'
            : 'Localji needs your location to automatically detect your city and show exact distances to nearby stores and deals.'}
        </Text>

        {isChecking ? (
          <ActivityIndicator size="large" color="#FF6200" style={styles.loader} />
        ) : (
          <View style={styles.actions}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.primaryBtn}
              onPress={() => DetectAndPinpointCity(true)}>
              <Ionicons name="locate" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {isGpsError ? 'Retry Location Detection' : 'Allow Location Access'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.secondaryBtn}
              onPress={() => Linking.openSettings()}>
              <Ionicons name="settings-outline" size={16} color="#FF6200" />
              <Text style={styles.secondaryBtnText}>Open App Settings</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

export default LocationPermissionScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6F8',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAECEF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFF5EE',
    borderWidth: 1,
    borderColor: '#FFE0C8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#14151A',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  loader: {
    marginVertical: 12,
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
