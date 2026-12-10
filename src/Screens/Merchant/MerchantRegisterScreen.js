import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Dropdown } from 'react-native-element-dropdown';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useBasicContext } from '../../context/basic_context';
import { useMerchantContext } from '../../context/merchant_context';
import { useLoginContext } from '../../context/login_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import colors from '../../Utils/colors';
import { requestCameraPermission, requestStoragePermission } from '../../Utils/permissions';
import { isNonEmpty, isValidEmail, isValidMobile } from '../../Utils/validation';

const MerchantRegisterScreen = props => {
  const { categories_array, FetchCategories, theme } = useBasicContext();
  const { RegisterMerchant, register_merchant_loading } = useMerchantContext();
  const { RefreshProfile } = useLoginContext();
  const t = theme || colors;

  const [businessName, setBusinessName] = useState('');
  const [categoryId, setCategoryId] = useState(1);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [verificationInfo, setVerificationInfo] = useState('');
  const [selectedImages, setSelectedImages] = useState([]);

  useEffect(() => {
    FetchCategories();
  }, []);

  const appendAssets = assets => {
    if (!assets?.length) return;
    const formatted = assets.map(a => {
      if (a.base64) {
        const mime = a.type || 'image/jpeg';
        return `data:${mime};base64,${a.base64}`;
      }
      return a.uri;
    }).filter(Boolean);
    setSelectedImages(prev => [...prev, ...formatted].slice(0, 6));
  };

  const handlePickFromGallery = async () => {
    const granted = await requestStoragePermission();
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Permission Required',
        textBody: 'Storage permission is needed to attach business photos.',
      });
      return;
    }
    const res = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 800,
      maxHeight: 800,
      includeBase64: true,
      selectionLimit: 5,
    });
    appendAssets(res?.assets);
  };

  const handleTakePhoto = async () => {
    const granted = await requestCameraPermission();
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Permission Required',
        textBody: 'Camera permission is needed to take a business photo.',
      });
      return;
    }
    const res = await launchCamera({
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 800,
      maxHeight: 800,
      includeBase64: true,
    });
    appendAssets(res?.assets);
  };

  const removeImage = idx => {
    setSelectedImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!isNonEmpty(businessName) || !isNonEmpty(address)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Business name and address are required.',
      });
      return;
    }
    if (!isValidMobile(contactNumber)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter a valid 10-digit contact number.',
      });
      return;
    }
    if (!isValidEmail(email)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter a valid business email.',
      });
      return;
    }
    if (selectedImages.length < 2) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Minimum 2 Photos Required',
        textBody: 'Please upload at least 2 business photos to create your merchant account.',
      });
      return;
    }

    const ok = await RegisterMerchant(
      {
        business_name: businessName.trim(),
        category_id: categoryId,
        address: address.trim(),
        city: city.trim(),
        contact_number: contactNumber.trim(),
        email: email.trim().toLowerCase(),
        description: description.trim(),
        verification_info: verificationInfo.trim(),
        images: selectedImages,
      },
      null,
    );
    if (ok) {
      await RefreshProfile();
      props.navigation.replace('MainTab');
    }
  };

  const categoryOptions = (categories_array || []).map(c => ({
    label: c.name,
    value: c.id,
  }));

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Merchant Onboarding"
        subtitle="PARTNER WITH LOCALJI"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={styles.scroll}
        keyboardVerticalOffset={72}>
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
            <CustomInput
              label="Business Name"
              value={businessName}
              onChangeText={setBusinessName}
            />

            <Text style={[styles.label, { color: t.gold }]}>BUSINESS CATEGORY</Text>
            <Dropdown
              style={[styles.dropdown, { backgroundColor: t.background, borderColor: t.border }]}
              placeholderStyle={[styles.dropdownPlaceholder, { color: t.textMuted }]}
              selectedTextStyle={[styles.dropdownText, { color: t.textWhite }]}
              containerStyle={[styles.dropdownContainer, { backgroundColor: t.surface, borderColor: t.border }]}
              itemTextStyle={[styles.dropdownItemText, { color: t.textWhite }]}
              activeColor={t.goldFaint}
              data={categoryOptions}
              labelField="label"
              valueField="value"
              value={categoryId}
              placeholder="Select Category"
              onChange={item => setCategoryId(item.value)}
            />

            <CustomInput
              label="Address"
              value={address}
              onChangeText={setAddress}
            />
            <CustomInput
              label="City"
              value={city}
              onChangeText={setCity}
            />
            <CustomInput
              label="Contact Number"
              value={contactNumber}
              onChangeText={setContactNumber}
              keyboardType="phone-pad"
              maxLength={10}
            />
            <CustomInput
              label="Business Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <CustomInput
              label="Description"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />
            <CustomInput
              label="Verification Info (GSTIN / Trade License)"
              value={verificationInfo}
              onChangeText={setVerificationInfo}
            />

            <View style={styles.photoHeader}>
              <Text style={[styles.label, { color: t.gold }]}>BUSINESS PHOTOS (MIN 2 REQUIRED)</Text>
              <Text
                style={[
                  styles.photoCount,
                  { color: selectedImages.length >= 2 ? t.success : t.warning },
                ]}>
                {selectedImages.length} / 2 min
              </Text>
            </View>

            <View style={styles.photoBtnRow}>
              <TouchableOpacity
                style={[styles.uploadBtn, { borderColor: t.gold, backgroundColor: t.goldFaint }]}
                onPress={handlePickFromGallery}>
                <Ionicons name="images-outline" size={18} color={t.gold} />
                <Text style={[styles.uploadText, { color: t.gold }]}>Gallery</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.uploadBtn, { borderColor: t.gold, backgroundColor: t.goldFaint }]}
                onPress={handleTakePhoto}>
                <Ionicons name="camera-outline" size={18} color={t.gold} />
                <Text style={[styles.uploadText, { color: t.gold }]}>Camera</Text>
              </TouchableOpacity>
            </View>

            {selectedImages.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbRow}>
                {selectedImages.map((uri, idx) => (
                  <View key={`img-${idx}`} style={styles.thumbWrap}>
                    <Image source={{ uri }} style={styles.thumb} />
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => removeImage(idx)}>
                      <Ionicons name="close" size={14} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            ) : null}

            <CustomButton
              title="Submit for Admin Approval"
              onPress={handleSubmit}
              loading={register_merchant_loading}
            />
          </View>
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default MerchantRegisterScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  dropdown: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
  },
  dropdownPlaceholder: { color: colors.textMuted, fontSize: 14 },
  dropdownText: { color: colors.white, fontSize: 14 },
  dropdownContainer: { backgroundColor: colors.surface, borderColor: colors.border },
  dropdownItemText: { color: colors.white, fontSize: 14 },
  photoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  photoCount: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  photoBtnRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    borderRadius: 10,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadText: { color: colors.gold, fontWeight: '700', fontSize: 13 },
  thumbRow: { gap: 10, marginBottom: 16 },
  thumbWrap: { position: 'relative' },
  thumb: {
    width: 82,
    height: 82,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 10,
    backgroundColor: colors.dangerDark,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
