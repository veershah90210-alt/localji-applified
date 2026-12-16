import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../context/login_context';
import { useBasicContext } from '../context/basic_context';
import CustomInput from '../Component/CustomInput';
import CustomButton from '../Component/CustomButton';
import KeyboardAwareContainer from '../Component/KeyboardAwareContainer';
import LocaljiLogo from '../Component/LocaljiLogo';
import LocaljiIcon from '../Component/LocaljiIcon';
import colors from '../Utils/colors';
import { isValidEmail, isNonEmpty } from '../Utils/validation';
import { fonts } from '../Utils/typography';

const LoginScreen = props => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { LoginUser, login_loading } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const insets = useSafeAreaInsets();

  const handleLogin = () => {
    if (!isValidEmail(email)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Email',
        textBody: 'Please enter a valid email address.',
      });
      return;
    }
    if (!isNonEmpty(password)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Password Required',
        textBody: 'Please enter your password.',
      });
      return;
    }
    LoginUser({ email: email.trim().toLowerCase(), password: password.trim() }, props);
  };

  return (
    <View style={[styles.container, { backgroundColor: t.background, paddingTop: insets.top }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />

      <KeyboardAwareContainer
        contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
        <View style={styles.header}>
          <LocaljiLogo size={76} showWordmark color={t.gold} />
          <Text style={[styles.subtitle, { color: t.textMuted, marginTop: 8 }]}>
            Local deals &amp; in-store coupons
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Text style={[styles.cardTitle, { color: t.textWhite }]}>Sign in to Localji</Text>
          <Text style={[styles.cardSubtitle, { color: t.textMuted }]}>
            Access nearby offers, saved QR passes, and your savings log.
          </Text>

          <CustomInput
            label="Email Address"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            icon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <CustomInput
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            icon="lock-closed-outline"
            secureTextEntry
            autoCapitalize="none"
          />

          <CustomButton
            title="Sign In"
            onPress={handleLogin}
            loading={login_loading}
            icon="log-in-outline"
            style={styles.loginBtn}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.secondaryPill, { backgroundColor: t.surface, borderColor: t.border }]}
          onPress={() => props.navigation.navigate('RegisterScreen')}>
          <LocaljiIcon name="signup" size={16} />
          <Text style={[styles.secondaryPillText, { color: t.textMuted }]}>
            New to Localji? <Text style={[styles.secondaryBold, { color: t.gold }]}>Create an account</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAwareContainer>
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 18,
  },
  header: {
    alignItems: 'center',
  },
  logoImg: {
    width: 96,
    height: 60,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#686B78',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBECEF',
    borderRadius: 18,
    padding: 20,
    elevation: 2,
    shadowColor: '#02060C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  cardTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    fontWeight: '900',
    color: '#02060C',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    color: '#686B78',
    marginBottom: 18,
    lineHeight: 19,
  },
  loginBtn: {
    marginTop: 6,
    borderRadius: 14,
    backgroundColor: '#FC8019',
  },
  secondaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBECEF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  secondaryPillText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: '#686B78',
    fontWeight: '600',
  },
  secondaryBold: {
    fontFamily: fonts.heading,
    color: '#FC8019',
    fontWeight: '800',
  },
});
