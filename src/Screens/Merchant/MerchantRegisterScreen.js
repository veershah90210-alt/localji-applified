import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import StoreAddressPicker from '../../Component/StoreAddressPicker';
import CityPickerField from '../../Component/CityPickerField';
import HighlightsInput from '../../Component/HighlightsInput';
import LocaljiIcon, { getCategorySvgIconName } from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';
import { requestCameraPermission, requestStoragePermission } from '../../Utils/permissions';
import { isNonEmpty, isValidEmail, isValidMobile } from '../../Utils/validation';

const MerchantRegisterScreen = props => {
  const {
    categories_array,
    cities_array,
    FetchCategories,
    FetchCities,
    theme,
  } = useBasicContext();
  const { RegisterMerchant, register_merchant_loading } = useMerchantContext();
  const { RefreshProfile } = useLoginContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const citySearchTimerRef = useRef(null);

  const [businessName, setBusinessName] = useState('');
  const [categoryId, setCategoryId] = useState(1);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [googlePlaceId, setGooglePlaceId] = useState('');
  const [addressSource, setAddressSource] = useState('city_center');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [openingHours, setOpeningHours] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [highlights, setHighlights] = useState('');
  const [description, setDescription] = useState('');
  const [verificationInfo, setVerificationInfo] = useState('');
  const [selectedImages, setSelectedImages] = useState([]);
  const [agreedPartnerTerms, setAgreedPartnerTerms] = useState(false);

  useEffect(() => {
    FetchCategories();
    FetchCities();
    return () => {
      if (citySearchTimerRef.current) {
        clearTimeout(citySearchTimerRef.current);
      }
    };
  }, []);

  const handleCitySearch = text => {
    if (citySearchTimerRef.current) {
      clearTimeout(citySearchTimerRef.current);
    }
    citySearchTimerRef.current = setTimeout(() => {
      FetchCities(String(text || '').trim());
    }, 150);
  };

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
      quality: 0.6,
      maxWidth: 720,
      maxHeight: 720,
      includeBase64: true,
      selectionLimit: 5,
    });
    if (res?.errorCode) {
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Image Picker Error',
        textBody: res.errorMessage || 'Unable to select photos from gallery.',
      });
      return;
    }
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
      quality: 0.6,
      maxWidth: 720,
      maxHeight: 720,
      includeBase64: true,
    });
    if (res?.errorCode) {
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Camera Error',
        textBody: res.errorMessage || 'Unable to capture photo.',
      });
      return;
    }
    appendAssets(res?.assets);
  };

  const removeImage = idx => {
    setSelectedImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!isNonEmpty(businessName)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Please enter your business name.',
      });
      return;
    }
    if (!isNonEmpty(city)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'City Required',
        textBody: 'Please select your store city from the dropdown.',
      });
      return;
    }
    if (!isNonEmpty(address)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Detailed Address Required',
        textBody: 'Please enter your detailed store address.',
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
    if (!agreedPartnerTerms) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Partner Agreement Required',
        textBody: 'Please agree to the Localji Merchant Partner Terms before submitting.',
      });
      return;
    }

    const ok = await RegisterMerchant(
      {
        business_name: businessName.trim(),
        category_id: categoryId,
        address: address.trim(),
        google_place_id: googlePlaceId,
        address_source: addressSource,
        city: city.trim() || 'Bengaluru',
        ...(latitude !== null && longitude !== null ? { latitude, longitude } : {}),
        contact_number: contactNumber.trim(),
        email: email.trim().toLowerCase(),
        website: website.trim(),
        opening_hours: openingHours.trim(),
        price_range: priceRange.trim(),
        highlights: highlights.trim(),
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

  const cityOptions = (cities_array || []).map(c => ({
    label: `${c.name}${c.state && c.state !== 'India' ? `, ${c.state}` : ''}`,
    value: c.name,
    cityObj: c,
  }));
  if (city && !cityOptions.some(o => o.value?.toLowerCase() === city.toLowerCase())) {
    cityOptions.unshift({ label: city, value: city, cityObj: null });
  }

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Create Business"
        subtitle="PARTNER WITH LOCALJI"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]}
        keyboardVerticalOffset={72}>
        {/* Section 1: Business Identity */}
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.stepBadge, { backgroundColor: t.gold }]}>
              <Text style={[styles.stepBadgeText, { color: t.onGold || '#101114' }]}>1</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Business Identity</Text>
          </View>

          <CustomInput
            label="Business Name *"
            placeholder="e.g., Domino's Pizza"
            value={businessName}
            onChangeText={setBusinessName}
          />

          <Text style={[styles.label, { color: t.gold }]}>BUSINESS CATEGORY *</Text>
          <Dropdown
            style={[styles.dropdown, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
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
            renderLeftIcon={() => {
              const selectedCat = categoryOptions.find(c => c.value === categoryId);
              return selectedCat ? (
                <View style={{ marginRight: 8 }}>
                  <LocaljiIcon name={getCategorySvgIconName(selectedCat.label)} size={18} />
                </View>
              ) : null;
            }}
            renderItem={item => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 }}>
                <LocaljiIcon name={getCategorySvgIconName(item.label)} size={18} />
                <Text style={{ color: t.textWhite, fontSize: 14, fontWeight: '600' }}>
                  {item.label}
                </Text>
              </View>
            )}
            onChange={item => setCategoryId(item.value)}
          />

          <CustomInput
            label="Description"
            placeholder="Tell customers what makes your store special..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />

          <CustomInput
            label="Opening Hours (Optional)"
            placeholder="e.g. Mon–Sun: 10:00 AM – 10:00 PM"
            value={openingHours}
            onChangeText={setOpeningHours}
          />

          <CustomInput
            label="Price Range (Optional)"
            placeholder="e.g. ₹₹ • ₹800 for two"
            value={priceRange}
            onChangeText={setPriceRange}
          />

          <HighlightsInput
            value={highlights}
            onChange={setHighlights}
          />
        </View>

        {/* Section 2: Store Location */}
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.stepBadge, { backgroundColor: t.gold }]}>
              <Text style={[styles.stepBadgeText, { color: t.onGold || '#101114' }]}>2</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Store Location</Text>
          </View>

          <CityPickerField
            label="CITY *"
            value={city}
            placeholder="Select your city..."
            onSelect={cityObj => {
              setCity(cityObj.name);
              setLatitude(cityObj.latitude ?? null);
              setLongitude(cityObj.longitude ?? null);
              setAddressSource('city_center');
            }}
          />

          <StoreAddressPicker
            address={address}
            city={city}
            latitude={latitude}
            longitude={longitude}
            addressSource={addressSource}
            onChange={loc => {
              setAddress(loc.address ?? '');
              if (loc.city) setCity(loc.city);
              setLatitude(loc.latitude ?? null);
              setLongitude(loc.longitude ?? null);
              setAddressSource(loc.address_source ?? 'city_center');
            }}
          />
        </View>

        {/* Section 3: Contact & Verification */}
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.stepBadge, { backgroundColor: t.gold }]}>
              <Text style={[styles.stepBadgeText, { color: t.onGold || '#101114' }]}>3</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Contact & Verification</Text>
          </View>

          <CustomInput
            label="Contact Number *"
            placeholder="10-digit mobile number"
            value={contactNumber}
            onChangeText={setContactNumber}
            keyboardType="phone-pad"
            maxLength={10}
          />
          <CustomInput
            label="Business Email *"
            placeholder="store@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <CustomInput
            label="Website (Optional)"
            placeholder="https://yourstore.com"
            value={website}
            onChangeText={setWebsite}
            keyboardType="url"
            autoCapitalize="none"
          />
          <CustomInput
            label="Verification Info (GSTIN / Trade License)"
            placeholder="Optional GSTIN or license number"
            value={verificationInfo}
            onChangeText={setVerificationInfo}
          />
        </View>

        {/* Section 4: Business Photos */}
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={styles.sectionHeader}>
            <View style={[styles.stepBadge, { backgroundColor: t.gold }]}>
              <Text style={[styles.stepBadgeText, { color: t.onGold || '#101114' }]}>4</Text>
            </View>
            <Text style={[styles.sectionTitle, { color: t.textWhite, flex: 1 }]}>Business Photos</Text>
            <Text
              style={[
                styles.photoCount,
                { color: selectedImages.length >= 2 ? t.success : t.warning, marginBottom: 0 },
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

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setAgreedPartnerTerms(prev => !prev)}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 10,
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: agreedPartnerTerms ? t.gold : t.border,
                backgroundColor: agreedPartnerTerms ? t.goldFaint : t.background,
                marginBottom: 14,
              }}>
              <Ionicons
                name={agreedPartnerTerms ? 'checkbox' : 'square-outline'}
                size={20}
                color={agreedPartnerTerms ? t.gold : t.textMuted}
                style={{ marginTop: 1 }}
              />
              <Text style={{ flex: 1, fontSize: 12, lineHeight: 18, color: t.textSecondary }}>
                I agree to honour all active, valid Localji coupons during their stated campaign period. I understand Localji may suspend or delist my business if valid redemptions are refused.
              </Text>
            </TouchableOpacity>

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
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  dropdownSearch: {
    borderRadius: 8,
    fontSize: 14,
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
    borderRadius: 12,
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
