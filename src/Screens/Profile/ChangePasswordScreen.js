import React, { useState } from 'react';
import { View, Text, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import colors from '../../Utils/colors';
import { isNonEmpty, isStrongPassword } from '../../Utils/validation';

const ChangePasswordScreen = props => {
  const { ChangePassword, password_loading } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSubmit = () => {
    const trimmedNew = newPassword.trim();
    const trimmedCurrent = currentPassword.trim();
    if (!isNonEmpty(trimmedCurrent)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter your current password.',
      });
      return;
    }
    if (!isStrongPassword(trimmedNew)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Weak Password',
        textBody: 'Password must be at least 6 characters with at least 1 number and 1 symbol.',
      });
      return;
    }
    if (trimmedNew !== confirmPassword.trim()) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Mismatch',
        textBody: 'New password and confirmation do not match.',
      });
      return;
    }
    if (trimmedNew === trimmedCurrent) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Password',
        textBody: 'New password must be different from your current password.',
      });
      return;
    }
    ChangePassword(
      {
        current_password: trimmedCurrent,
        new_password: trimmedNew,
      },
      props,
    );
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Change Password"
        subtitle="ACCOUNT SECURITY"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={styles.scroll}
        keyboardVerticalOffset={72}>
        <View style={[styles.infoBox, { backgroundColor: t.goldFaint, borderColor: t.border }]}>
          <Ionicons name="shield-checkmark-outline" size={20} color={t.gold} />
          <Text style={[styles.infoText, { color: t.textSecondary }]}>
            Choose a strong password with at least 6 characters, 1 number, and 1 symbol that you don't use elsewhere.
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <CustomInput
            label="Current Password"
            placeholder="Enter current password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            icon="lock-closed-outline"
            secureTextEntry
            autoCapitalize="none"
          />
          <CustomInput
            label="New Password"
            placeholder="Min. 6 chars, 1 number & 1 symbol"
            value={newPassword}
            onChangeText={setNewPassword}
            icon="key-outline"
            secureTextEntry
            autoCapitalize="none"
          />
          <CustomInput
            label="Confirm New Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            icon="checkmark-circle-outline"
            secureTextEntry
            autoCapitalize="none"
          />

          <CustomButton
            title="Update Password"
            onPress={handleSubmit}
            loading={password_loading}
            icon="shield-outline"
            style={styles.submitBtn}
          />
        </View>
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default ChangePasswordScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  infoText: { flex: 1, fontSize: 12, lineHeight: 17 },
  card: {
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
  },
  submitBtn: { marginTop: 6 },
});
