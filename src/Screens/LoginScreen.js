import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../context/login_context';
import CustomInput from '../Component/CustomInput';
import CustomButton from '../Component/CustomButton';
import GlassCard from '../Component/GlassCard';
import KeyboardAwareContainer from '../Component/KeyboardAwareContainer';
import { isValidEmail, isNonEmpty } from '../Utils/validation';

const { width: SCREEN_W } = Dimensions.get('window');

const LoginScreen = props => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { LoginUser, login_loading } = useLoginContext();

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
    LoginUser({ email: email.trim().toLowerCase(), password: password.trim() }, props);
  };

  return (
    <LinearGradient
      colors={['#FFFFFF', '#FFFBF6', '#FFF5EB']}
      style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* Subtle Ambient Tangerine Glow behind the Top Emblem */}
      <View pointerEvents="none" style={styles.glowWrap}>
        <Svg width={SCREEN_W} height={260}>
          <Defs>
            <RadialGradient id="loginGlow" cx="50%" cy="45%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#FF6B00" stopOpacity="0.18" />
              <Stop offset="60%" stopColor="#FF9E44" stopOpacity="0.08" />
              <Stop offset="100%" stopColor="#FFF5EB" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse
            cx={SCREEN_W / 2}
            cy={115}
            rx={SCREEN_W * 0.45}
            ry={110}
            fill="url(#loginGlow)"
          />
        </Svg>
      </View>

      <KeyboardAwareContainer contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View style={styles.glassEmblem}>
            <Image
              source={require('../assets/images/logo.png')}
              style={styles.logoImg}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.subtitle}>
            Discover hyperlocal deals &amp; rewards
          </Text>
        </View>

        <GlassCard style={styles.card}>
          <Text style={styles.cardTitle}>Welcome back</Text>
          <Text style={styles.cardSubtitle}>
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
        </GlassCard>

        <TouchableOpacity
          activeOpacity={0.82}
          style={styles.secondaryPill}
          onPress={() => props.navigation.navigate('RegisterScreen')}>
          <Ionicons name="person-add-outline" size={16} color="#FF6200" />
          <Text style={styles.secondaryPillText}>
            New to Localji? <Text style={styles.secondaryBold}>Create an Account</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  glowWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 32,
    gap: 20,
  },
  header: {
    alignItems: 'center',
  },
  glassEmblem: {
    width: 118,
    height: 84,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.26)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 5,
    marginBottom: 12,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF6200',
    letterSpacing: 0.2,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    borderColor: 'rgba(255, 130, 40, 0.25)',
    borderRadius: 22,
    padding: 22,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1A1512',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#6E6259',
    marginBottom: 20,
    lineHeight: 19,
  },
  loginBtn: {
    marginTop: 6,
    borderRadius: 28,
    backgroundColor: '#FF6200',
  },
  secondaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.24)',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 20,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  secondaryPillText: {
    fontSize: 14,
    color: '#6E6259',
    fontWeight: '600',
  },
  secondaryBold: {
    color: '#FF6200',
    fontWeight: '800',
  },
});
