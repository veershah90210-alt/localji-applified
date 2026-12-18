import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import LocaljiLogo from '../../Component/LocaljiLogo';
import LocaljiIcon from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';
import { isValidEmail, isValidMobile, isNonEmpty, isStrongPassword } from '../../Utils/validation';
import { fonts } from '../../Utils/typography';

const RegisterScreen = props => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('customer');

  const { RegisterUser, register_loading } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;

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
    if (!isStrongPassword(password)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Weak Password',
        textBody: 'Password must be at least 6 characters with at least 1 number and 1 symbol.',
      });
      return;
    }

    RegisterUser(
      {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password: password.trim(),
        role,
      },
      props,
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Create Account"
        subtitle="LOCALJI"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={styles.scroll}
        keyboardVerticalOffset={72}>
        <View style={[styles.heroRow, { backgroundColor: t.surface, borderColor: t.border }]}>
          <LocaljiLogo size={42} showWordmark color={t.gold} />
          <View style={styles.heroTextWrap}>
            <Text style={[styles.heroTitle, { color: t.textWhite }]}>Save at neighborhood stores</Text>
            <Text style={[styles.heroSub, { color: t.textMuted }]}>
              Claim QR coupons for cafes, salons, dining, and retail near you.
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: t.textMuted }]}>I AM JOINING AS</Text>
        <View style={styles.roleRow}>
          {[
            {
              key: 'customer',
              label: 'Shopper',
              desc: 'Claim deals & save daily',
              icon: 'person-outline',
            },
            {
              key: 'merchant',
              label: 'Merchant',
              desc: 'Grow footfall & sales',
              icon: 'storefront-outline',
            },
          ].map(item => {
            const active = role === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.85}
                style={[
                  styles.roleCard,
                  { backgroundColor: t.surface, borderColor: t.border },
                  active && { backgroundColor: t.goldFaint, borderColor: t.gold },
                ]}
                onPress={() => setRole(item.key)}>
                <View
                  style={[
                    styles.roleIconBox,
                    { backgroundColor: t.goldFaint },
                    active && { backgroundColor: t.gold },
                  ]}>
                  <LocaljiIcon
                    name={item.key === 'customer' ? 'customer' : 'business'}
                    size={20}
                    inkColor={active ? '#FFFFFF' : undefined}
                    accentColor={active ? '#FFFFFF' : undefined}
                  />
                </View>
                <Text style={[styles.roleTitle, { color: t.textWhite }, active && { color: t.gold, fontWeight: '800' }]}>
                  {item.label}
                </Text>
                <Text style={[styles.roleDesc, { color: t.textMuted }]}>{item.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.formCard, { backgroundColor: t.surface, borderColor: t.border }]}>
          <CustomInput
            label="Full Name *"
            placeholder="e.g., Aarav Sharma"
            value={name}
            onChangeText={setName}
            icon="person-outline"
          />
          <CustomInput
            label="Email Address *"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            icon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <CustomInput
            label="Mobile Number *"
            placeholder="10-digit mobile number"
            value={phone}
            onChangeText={setPhone}
            icon="call-outline"
            keyboardType="phone-pad"
            maxLength={10}
          />
          <CustomInput
            label="Password *"
            placeholder="Min. 6 chars, 1 number & 1 symbol"
            value={password}
            onChangeText={setPassword}
            icon="lock-closed-outline"
            rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
            onRightIconPress={() => setShowPassword(prev => !prev)}
            secureTextEntry={!showPassword}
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

        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.footerLink}
          onPress={() => props.navigation.goBack()}>
          <Text style={[styles.footerText, { color: t.textMuted }]}>
            Already have an account?{' '}
            <Text style={[styles.footerHighlight, { color: t.gold }]}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAwareContainer>
    </View>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  scroll: {
    padding: 16,
    paddingBottom: 96,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EBECEF',
    marginBottom: 16,
  },
  logo: {
    width: 48,
    height: 38,
  },
  heroTextWrap: {
    flex: 1,
  },
  heroTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '900',
    color: '#14151A',
  },
  heroSub: {
    fontSize: 12.5,
    color: '#6B7280',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#6B7280',
    marginBottom: 8,
    marginLeft: 2,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  roleCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#F3E5D8',
    alignItems: 'center',
  },
  roleCardActive: {
    backgroundColor: '#FFF7F2',
    borderColor: '#FF6200',
  },
  roleIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFF5EE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  roleIconBoxActive: {
    backgroundColor: '#FF6200',
  },
  roleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
  },
  roleTitleActive: {
    color: '#FF6200',
    fontWeight: '800',
  },
  roleDesc: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F3E5D8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  submitBtn: {
    marginTop: 6,
    borderRadius: 14,
  },
  footerLink: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  footerText: {
    fontSize: 13.5,
    color: '#6B7280',
  },
  footerHighlight: {
    color: '#FF6200',
    fontWeight: '800',
  },
});
