import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import GlassCard from '../../Component/GlassCard';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import colors from '../../Utils/colors';
import { isValidEmail, isValidMobile, isNonEmpty } from '../../Utils/validation';

const RegisterScreen = props => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');

  const { RegisterUser, register_loading } = useLoginContext();
  const { theme, selected_location, DetectAndPinpointCity } = useBasicContext();
  const t = theme || colors;

  useEffect(() => {
    if (selected_location?.mode !== 'gps') {
      DetectAndPinpointCity(false);
    }
  }, []);

  const handleRegister = async () => {
    if (!isNonEmpty(name)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter your full name.',
      });
      return;
    }
    if (!isValidEmail(email)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter a valid email address.',
      });
      return;
    }
    if (!isValidMobile(phone)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter a valid 10-digit mobile number.',
      });
      return;
    }
    if (password.trim().length < 6) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Weak Password',
        textBody: 'Password must be at least 6 characters.',
      });
      return;
    }

    let loc = selected_location;
    if (loc?.mode !== 'gps') {
      const detected = await DetectAndPinpointCity(false);
      if (detected) {
        loc = detected;
      }
    }

    RegisterUser(
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password: password.trim(),
        role,
        city: loc?.city || 'Bengaluru',
        latitude: loc?.latitude,
        longitude: loc?.longitude,
      },
      props,
    );
  };

  return (
    <LinearGradient colors={['#FFFFFF', '#FFFBF6', '#FFF5EB']} style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />
      <CustomHeader
        title="Create Account"
        subtitle="JOIN LOCALJI"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={styles.scroll}
        keyboardVerticalOffset={72}>
          <Text style={[styles.roleLabel, { color: t.gold }]}>Select Account Type</Text>
          <View style={styles.roleRow}>
            {[
              { key: 'customer', label: 'Customer' },
              { key: 'merchant', label: 'Merchant Partner' },
            ].map(item => (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.rolePill,
                  { backgroundColor: t.surface, borderColor: t.border },
                  role === item.key && { backgroundColor: t.gold, borderColor: t.gold },
                ]}
                onPress={() => setRole(item.key)}>
                <Text
                  style={[
                    styles.roleText,
                    { color: t.textSecondary },
                    role === item.key && { color: t.white, fontWeight: '800' },
                  ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <GlassCard style={styles.card}>
            <CustomInput
              label="Full Name"
              value={name}
              onChangeText={setName}
              icon="person-outline"
            />
            <CustomInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              icon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <CustomInput
              label="Mobile Number"
              value={phone}
              onChangeText={setPhone}
              icon="call-outline"
              keyboardType="phone-pad"
              maxLength={10}
            />
            <CustomInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              icon="lock-closed-outline"
              secureTextEntry
              autoCapitalize="none"
            />

            <CustomButton
              title="Create Account"
              onPress={handleRegister}
              loading={register_loading}
              icon="checkmark-circle-outline"
              style={styles.submitBtn}
            />
          </GlassCard>
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  roleLabel: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  rolePill: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  rolePillActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  roleText: {
    color: colors.textSecondary,
    fontWeight: '700',
    fontSize: 14,
  },
  roleTextActive: {
    color: colors.themecolor,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.25)',
  },
  submitBtn: {
    marginTop: 8,
    borderRadius: 28,
  },
});
