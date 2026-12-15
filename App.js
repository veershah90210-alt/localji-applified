import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Image,
  StyleSheet,
  Dimensions,
  Platform,
  Linking,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { Provider as PaperProvider } from 'react-native-paper';
import { AlertNotificationRoot } from '@sokunsamnang/react-native-alert-notification';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import DeviceInfo from 'react-native-device-info';
import axios from 'axios';
import Navigation from './src/Navigation';
import LocationPermissionScreen from './src/Screens/LocationPermissionScreen';
import colors from './src/Utils/colors';
import { ACCEPT_HEADER, get_version_url } from './src/Utils/baseUrl';

// Context Providers
import { Loginprovider, useLoginContext } from './src/context/login_context';
import { Basicprovider, useBasicContext } from './src/context/basic_context';
import { Offerprovider } from './src/context/offer_context';
import { Couponprovider } from './src/context/coupon_context';
import { Merchantprovider } from './src/context/merchant_context';
import { Adminprovider } from './src/context/admin_context';

const { width } = Dimensions.get('window');

const ThemedAppShell = ({ children }) => {
  const { theme, location_status } = useBasicContext();
  const { token, user_info } = useLoginContext();
  const bg = theme?.themecolor || colors.themecolor;
  const barStyle = theme?.statusBar || 'dark-content';
  const isCustomer = !user_info?.role || user_info.role === 'customer';
  const showLocationGate = Boolean(token) && isCustomer && location_status !== 'granted';
  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={barStyle} />
      {showLocationGate ? <LocationPermissionScreen /> : children}
    </View>
  );
};

function App() {
  const [isConnected, setIsConnected] = useState(true);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected ?? true);
    });
    checkForUpdate();
    return () => unsubscribe();
  }, []);

  const checkForUpdate = () => {
    axios
      .get(get_version_url, { headers: { Accept: ACCEPT_HEADER } })
      .then(res => {
        const c_version = DeviceInfo.getVersion();
        const u_version =
          Platform.OS === 'ios'
            ? res.data?.data?.ios_version
            : res.data?.data?.android_version;
        const forceUpdate = Boolean(res.data?.data?.force_update);
        if (forceUpdate && u_version && c_version !== u_version) {
          setShowUpdateModal(true);
        }
      })
      .catch(err => console.log('Version check err:', err));
  };

  const handleUpdatePress = () => {
    setShowUpdateModal(false);
    const storeUrl =
      Platform.OS === 'ios'
        ? 'https://apps.apple.com/app/localji'
        : 'https://play.google.com/store/apps/details?id=com.localji';
    Linking.openURL(storeUrl);
  };

  return (
    <SafeAreaProvider>
      <PaperProvider>
      <AlertNotificationRoot>
        <Loginprovider>
          <Basicprovider>
            <Offerprovider>
              <Couponprovider>
                <Merchantprovider>
                  <Adminprovider>
                    <ThemedAppShell>
                      <Navigation />

                      {/* Offline Modal */}
                      <Modal visible={!isConnected} transparent animationType="fade">
                        <View style={styles.modalOverlay}>
                          <View style={styles.modalCard}>
                            <Image
                              source={require('./src/assets/images/nonetwork.png')}
                              style={styles.noNetImg}
                            />
                            <Text style={styles.modalTitle}>No Internet</Text>
                            <Text style={styles.modalSub}>
                              You are offline. Please check your connection.
                            </Text>
                          </View>
                        </View>
                      </Modal>

                      {/* App Update Modal */}
                      <Modal
                        visible={showUpdateModal}
                        transparent
                        animationType="none"
                        statusBarTranslucent>
                        <View style={styles.modalOverlay}>
                          <View style={styles.updateCard}>
                            <View style={styles.updateHeader}>
                              <Text style={styles.updateTitle}>Update Available!</Text>
                              <Text style={styles.updateVer}>
                                Version {DeviceInfo.getVersion()}
                              </Text>
                            </View>
                            <View style={styles.updateBody}>
                              <Text style={styles.updateMsg}>
                                A new version of Localji is available. Please update to continue.
                              </Text>
                              <TouchableOpacity
                                style={styles.updateBtn}
                                onPress={handleUpdatePress}>
                                <Text style={styles.updateBtnText}>Update Now</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      </Modal>
                    </ThemedAppShell>
                  </Adminprovider>
                </Merchantprovider>
              </Couponprovider>
            </Offerprovider>
          </Basicprovider>
        </Loginprovider>
      </AlertNotificationRoot>
    </PaperProvider>
    </SafeAreaProvider>
  );
}

export default App;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.themecolor },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '80%',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  noNetImg: { width: 90, height: 90, marginBottom: 15, resizeMode: 'contain' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6, color: colors.white },
  modalSub: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  updateCard: {
    width: width * 0.88,
    backgroundColor: colors.surface,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  updateHeader: { backgroundColor: colors.themecolor, padding: 20, alignItems: 'center' },
  updateTitle: { fontSize: 20, fontWeight: '800', color: colors.gold },
  updateVer: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  updateBody: { padding: 20, alignItems: 'center' },
  updateMsg: { fontSize: 14, textAlign: 'center', color: colors.textSecondary, marginBottom: 20 },
  updateBtn: {
    backgroundColor: colors.themecolor1,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  updateBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
});
