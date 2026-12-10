import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import colors from '../../Utils/colors';

const MerchantSettingsScreen = props => {
  const {
    merchant_profile,
    FetchMerchantDashboard,
    UpdateMerchantProfile,
    update_profile_loading,
    FetchMerchantStaff,
    AddMerchantStaff,
    staff_array,
    add_staff_loading,
  } = useMerchantContext();
  const { theme } = useBasicContext();
  const t = theme || colors;

  const [businessName, setBusinessName] = useState(
    merchant_profile?.business_name || '',
  );
  const [address, setAddress] = useState(merchant_profile?.address || '');
  const [contactNumber, setContactNumber] = useState(
    merchant_profile?.contact_number || '',
  );
  const [description, setDescription] = useState(merchant_profile?.description || '');

  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');

  useEffect(() => {
    setBusinessName(merchant_profile?.business_name || '');
    setAddress(merchant_profile?.address || '');
    setContactNumber(merchant_profile?.contact_number || '');
    setDescription(merchant_profile?.description || '');
  }, [merchant_profile]);

  useFocusEffect(
    useCallback(() => {
      FetchMerchantDashboard(props);
      FetchMerchantStaff(props);
    }, []),
  );

  const handleSaveProfile = () => {
    UpdateMerchantProfile(
      {
        business_name: businessName.trim(),
        address: address.trim(),
        contact_number: contactNumber.trim(),
        description: description.trim(),
      },
      props,
    );
  };

  const handleAddStaff = () => {
    if (!staffEmail.trim() || !staffName.trim()) return;
    AddMerchantStaff(
      {
        email: staffEmail.trim().toLowerCase(),
        staff_name: staffName.trim(),
        can_scan_qr: 1,
      },
      props,
    );
    setStaffEmail('');
    setStaffName('');
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Business & Staff"
        subtitle="MERCHANT SETTINGS"
        onBack={() => props.navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {!merchant_profile ? (
          <View style={styles.card}>
            <Text style={styles.sectionHeading}>NO BUSINESS REGISTERED YET</Text>
            <CustomButton
              title="Register Your Business"
              onPress={() => props.navigation.navigate('MerchantRegisterScreen')}
            />
          </View>
        ) : (
          <>
        <View style={styles.card}>
          <Text style={styles.sectionHeading}>BUSINESS PROFILE</Text>
          <CustomInput
            label="Business Name"
            value={businessName}
            onChangeText={setBusinessName}
          />
          <CustomInput label="Address" value={address} onChangeText={setAddress} />
          <CustomInput
            label="Contact Number"
            value={contactNumber}
            onChangeText={setContactNumber}
            keyboardType="phone-pad"
          />
          <CustomInput
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={2}
          />
          <CustomButton
            title="Update Business Profile"
            onPress={handleSaveProfile}
            loading={update_profile_loading}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionHeading}>AUTHORIZED STAFF ACCOUNTS</Text>
          {(staff_array || []).map(s => (
            <View key={s.id} style={styles.staffRow}>
              <Text style={styles.staffName}>{s.staff_name}</Text>
              <Text style={styles.staffEmail}>
                {s.email} • {s.role_title}
              </Text>
            </View>
          ))}

          <CustomInput
            label="Staff Member Name"
            value={staffName}
            onChangeText={setStaffName}
            placeholder="Cashier Name"
            style={styles.staffInput}
          />
          <CustomInput
            label="Registered User Email"
            value={staffEmail}
            onChangeText={setStaffEmail}
            placeholder="staff@example.com"
            autoCapitalize="none"
          />
          <CustomButton
            title="Authorize Staff for QR Scan"
            variant="outline"
            onPress={handleAddStaff}
            loading={add_staff_loading}
          />
        </View>
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
};

export default MerchantSettingsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  sectionHeading: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  staffRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 165, 116, 0.15)',
  },
  staffName: { color: colors.white, fontSize: 14, fontWeight: '700' },
  staffEmail: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  staffInput: { marginTop: 14 },
});
