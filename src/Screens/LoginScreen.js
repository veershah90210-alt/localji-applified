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

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.badge}>
              <Ionicons name="pricetags" size={32} color={colors.themecolor} />
            </View>
            <Text style={styles.title}>LOCALJI</Text>
            <Text style={styles.subtitle}>Sign in to discover nearby deals</Text>
          </View>

          <View style={styles.card}>
            <CustomInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              icon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <CustomInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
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
            <Text style={styles.footerText}>New to Localji?</Text>
            <TouchableOpacity
              onPress={() => props.navigation.navigate('RegisterScreen')}>
              <Text style={styles.linkText}> Create an Account</Text>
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
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  badge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 4,
  },
  subtitle: {
    color: colors.gold,
    fontSize: 13,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loginBtn: {
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },
  footerText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  linkText: {
    color: colors.gold,
    fontSize: 14,
    fontWeight: '700',
  },
});
