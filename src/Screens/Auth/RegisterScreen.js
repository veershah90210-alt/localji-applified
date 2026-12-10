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
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../../context/login_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import colors from '../../Utils/colors';
import { isValidEmail, isValidMobile, isNonEmpty } from '../../Utils/validation';

const RegisterScreen = props => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');

  const { RegisterUser, register_loading } = useLoginContext();

  const handleRegister = () => {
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
    if (password.length < 6) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Weak Password',
        textBody: 'Password must be at least 6 characters.',
      });
      return;
    }

    RegisterUser(
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        role,
      },
      props,
    );
  };

  return (
    <LinearGradient colors={colors.gradient} style={styles.container}>
      <StatusBar backgroundColor={colors.themecolor} barStyle="light-content" />
      <CustomHeader
        title="Create Account"
        subtitle="JOIN LOCALJI"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.roleLabel}>Select Account Type</Text>
          <View style={styles.roleRow}>
            {[
              { key: 'customer', label: 'Customer' },
              { key: 'merchant', label: 'Merchant Partner' },
            ].map(item => (
              <TouchableOpacity
                key={item.key}
                style={[styles.rolePill, role === item.key && styles.rolePillActive]}
                onPress={() => setRole(item.key)}>
                <Text
                  style={[
                    styles.roleText,
                    role === item.key && styles.roleTextActive,
                  ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.card}>
            <CustomInput
              label="Full Name"
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              icon="person-outline"
            />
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
              label="Mobile Number"
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit mobile number"
              icon="call-outline"
              keyboardType="phone-pad"
              maxLength={10}
            />
            <CustomInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 6 characters"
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
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    borderRadius: 12,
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
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  submitBtn: {
    marginTop: 8,
  },
});
