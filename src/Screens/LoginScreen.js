import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../context/login_context';
import { useBasicContext } from '../context/basic_context';
import CustomInput from '../Component/CustomInput';
import CustomButton from '../Component/CustomButton';
import colors from '../Utils/colors';
import { isValidEmail, isNonEmpty } from '../Utils/validation';

const LoginScreen = props => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { LoginUser, login_loading } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;

  const handleLogin = () => {
    if (!isValidEmail(email)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter a valid email address.',
      });
      return;
    }
    if (!isNonEmpty(password)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter your password.',
      });
      return;
    }
    LoginUser({ email: email.trim().toLowerCase(), password }, props);
  };

  const isDark = t.mode !== 'light';

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View
              style={[
                styles.badgeOuter,
                { backgroundColor: t.goldFaint, borderColor: t.goldMuted },
              ]}>
              <View style={[styles.badge, { backgroundColor: t.gold }]}>
                <Ionicons
                  name="pricetags"
                  size={30}
                  color={isDark ? t.themecolor : '#FFFFFF'}
                />
              </View>
            </View>
            <Text style={[styles.title, { color: t.textWhite }]}>LOCALJI</Text>
            <Text style={[styles.subtitle, { color: t.gold }]}>
              Discover hyperlocal deals &amp; rewards
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: t.surface,
                borderColor: t.border,
              },
              !isDark && styles.cardLightShadow,
            ]}>
            <Text style={[styles.cardTitle, { color: t.textWhite }]}>Welcome back</Text>
            <Text style={[styles.cardSubtitle, { color: t.textMuted }]}>
              Sign in with your email and password to continue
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

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: t.textMuted }]}>New to Localji?</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => props.navigation.navigate('RegisterScreen')}>
              <Text style={[styles.linkText, { color: t.gold }]}> Create an Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  badgeOuter: {
    padding: 8,
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 16,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 5,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
    letterSpacing: 0.3,
  },
  card: {
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
  },
  cardLightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    marginBottom: 20,
    lineHeight: 18,
  },
  loginBtn: {
    marginTop: 6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    fontSize: 14,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
