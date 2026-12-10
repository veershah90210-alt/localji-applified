import React, { useState } from 'react';
import { View, ScrollView, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../../context/login_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import colors from '../../Utils/colors';
import { isNonEmpty, isValidMobile } from '../../Utils/validation';

const EditProfileScreen = props => {
  const { user_info, UpdateProfile, profile_loading } = useLoginContext();
  const [name, setName] = useState(user_info?.name || '');
  const [phone, setPhone] = useState(user_info?.phone || '');
  const [city, setCity] = useState(user_info?.city || 'Bengaluru');

  const handleSave = () => {
    if (!isNonEmpty(name)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Name is required.',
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
    UpdateProfile({ name: name.trim(), phone: phone.trim(), city: city.trim() }, props);
  };

  return (
    <LinearGradient colors={colors.gradient} style={styles.container}>
      <StatusBar backgroundColor={colors.themecolor} barStyle="light-content" />
      <CustomHeader
        title="Edit Profile"
        subtitle="PERSONAL DETAILS"
        onBack={() => props.navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <CustomInput label="Full Name" value={name} onChangeText={setName} icon="person-outline" />
          <CustomInput
            label="Mobile Number"
            value={phone}
            onChangeText={setPhone}
            icon="call-outline"
            keyboardType="phone-pad"
            maxLength={10}
          />
          <CustomInput label="City" value={city} onChangeText={setCity} icon="location-outline" />
          <CustomButton title="Save Changes" onPress={handleSave} loading={profile_loading} />
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

export default EditProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
