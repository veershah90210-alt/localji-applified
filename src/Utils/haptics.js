import { PermissionsAndroid, Platform, Vibration } from 'react-native';

let canVibrateAndroid = null;

const ensureAndroidVibrateChecked = async () => {
  if (Platform.OS !== 'android') return true;
  if (canVibrateAndroid !== null) return canVibrateAndroid;
  try {
    canVibrateAndroid = await PermissionsAndroid.check('android.permission.VIBRATE');
  } catch (_e) {
    canVibrateAndroid = false;
  }
  return canVibrateAndroid;
};

/**
 * Safe tactile feedback helper that skips Vibration on Android builds
 * missing android.permission.VIBRATE in the installed APK.
 */
export const triggerLightImpact = () => {
  if (Platform.OS === 'android') {
    ensureAndroidVibrateChecked().then(ok => {
      if (ok) {
        try {
          Vibration.vibrate(10);
        } catch (_e) {
          // Ignore
        }
      }
    });
    return;
  }
  try {
    Vibration.vibrate(10);
  } catch (_e) {
    // Ignore
  }
};

export const triggerSelectionHaptic = () => {
  if (Platform.OS === 'android') {
    ensureAndroidVibrateChecked().then(ok => {
      if (ok) {
        try {
          Vibration.vibrate(6);
        } catch (_e) {
          // Ignore
        }
      }
    });
    return;
  }
  try {
    Vibration.vibrate(6);
  } catch (_e) {
    // Ignore
  }
};
