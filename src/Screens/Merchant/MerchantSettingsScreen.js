import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Modal,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Dropdown } from 'react-native-element-dropdown';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import StoreAddressPicker from '../../Component/StoreAddressPicker';
import colors from '../../Utils/colors';
import { parseMerchantImages } from '../../Utils/media';
import { requestCameraPermission, requestStoragePermission } from '../../Utils/permissions';

const MerchantSettingsScreen = props => {
  const {
    merchant_profile,
    FetchMerchantDashboard,
    UpdateMerchantProfile,
    update_profile_loading,
    FetchMerchantStaff,
    AddMerchantStaff,
    UpdateMerchantStaff,
    RemoveMerchantStaff,
    staff_array,
    add_staff_loading,
    update_staff_loading,
    remove_staff_loading,
  } = useMerchantContext();
  const { theme, cities_array, FetchCities } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const citySearchTimerRef = useRef(null);

  useEffect(() => {
    FetchCities();
    return () => {
      if (citySearchTimerRef.current) clearTimeout(citySearchTimerRef.current);
    };
  }, []);

  const handleCitySearch = text => {
    if (citySearchTimerRef.current) clearTimeout(citySearchTimerRef.current);
    citySearchTimerRef.current = setTimeout(() => {
      FetchCities(String(text || '').trim());
    }, 150);
  };

  const [businessName, setBusinessName] = useState(
    merchant_profile?.business_name || '',
  );
  const [city, setCity] = useState(merchant_profile?.city || '');
  const [address, setAddress] = useState(merchant_profile?.address || '');
  const [landmark, setLandmark] = useState(merchant_profile?.landmark || '');
  const [latitude, setLatitude] = useState(merchant_profile?.latitude ?? null);
  const [longitude, setLongitude] = useState(merchant_profile?.longitude ?? null);
  const [googlePlaceId, setGooglePlaceId] = useState(merchant_profile?.google_place_id || '');
  const [addressSource, setAddressSource] = useState(
    merchant_profile?.address_source || 'openstreetmap',
  );
  const [contactNumber, setContactNumber] = useState(
    merchant_profile?.contact_number || '',
  );
  const [openingHours, setOpeningHours] = useState(
    merchant_profile?.opening_hours || '',
  );
  const [priceRange, setPriceRange] = useState(
    merchant_profile?.price_range || '',
  );
  const [website, setWebsite] = useState(merchant_profile?.website || '');
  const [highlights, setHighlights] = useState(merchant_profile?.highlights || '');
  const [description, setDescription] = useState(merchant_profile?.description || '');
  const [images, setImages] = useState(parseMerchantImages(merchant_profile));
  const [previewUri, setPreviewUri] = useState(null);

  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [roleTier, setRoleTier] = useState('staff'); // 'staff' | 'manager'
  const [removeTarget, setRemoveTarget] = useState(null);

  const isOwner = Boolean(merchant_profile?.is_owner);
  const roleLabel = !merchant_profile
    ? 'ONBOARDING'
    : isOwner
    ? 'OWNER'
    : (merchant_profile?.role_title || merchant_profile?.role_tier || 'STAFF').toUpperCase();

  useEffect(() => {
    setBusinessName(merchant_profile?.business_name || '');
    setCity(merchant_profile?.city || '');
    setAddress(merchant_profile?.address || '');
    setLandmark(merchant_profile?.landmark || '');
    setLatitude(merchant_profile?.latitude ?? null);
    setLongitude(merchant_profile?.longitude ?? null);
    setGooglePlaceId(merchant_profile?.google_place_id || '');
    setAddressSource(merchant_profile?.address_source || 'openstreetmap');
    setContactNumber(merchant_profile?.contact_number || '');
    setOpeningHours(merchant_profile?.opening_hours || '');
    setPriceRange(merchant_profile?.price_range || '');
    setWebsite(merchant_profile?.website || '');
    setHighlights(merchant_profile?.highlights || '');
    setDescription(merchant_profile?.description || '');
    setImages(parseMerchantImages(merchant_profile));
  }, [merchant_profile]);

  const appendAssets = assets => {
    if (!assets?.length) return;
    const formatted = assets
      .map(a => {
        if (a.base64) {
          const mime = a.type || 'image/jpeg';
          return `data:${mime};base64,${a.base64}`;
        }
        return a.uri;
      })
      .filter(Boolean);
    setImages(prev => [...prev, ...formatted].slice(0, 10));
  };

  const handlePickFromGallery = async () => {
    if (!isOwner) return;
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
    if (!isOwner) return;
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

  const handleRemoveImage = idx => {
    if (!isOwner) return;
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  useFocusEffect(
    useCallback(() => {
      FetchMerchantDashboard(props);
      FetchMerchantStaff(props);
    }, []),
  );

  const handleSaveProfile = () => {
    if (!isOwner) return;
    if (addressSource === 'manual' && !landmark.trim()) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Landmark Required',
        textBody: 'Please enter a nearby landmark when adding address manually.',
      });
      return;
    }
    UpdateMerchantProfile(
      {
        business_name: businessName.trim(),
        city: city.trim(),
        address: address.trim(),
        landmark: landmark.trim(),
        google_place_id: googlePlaceId,
        address_source: addressSource,
        ...(latitude !== null && longitude !== null ? { latitude, longitude } : {}),
        contact_number: contactNumber.trim(),
        opening_hours: openingHours.trim(),
        price_range: priceRange.trim(),
        website: website.trim(),
        highlights: highlights.trim(),
        description: description.trim(),
        images,
      },
      props,
    );
  };

  const handleInviteStaff = () => {
    if (!isOwner || !staffEmail.trim() || !staffName.trim()) return;
    AddMerchantStaff(
      {
        email: staffEmail.trim().toLowerCase(),
        staff_name: staffName.trim(),
        role_tier: roleTier,
        role_title: roleTier === 'manager' ? 'Manager' : 'Cashier',
        can_scan_qr: 1,
        can_manage_campaigns: roleTier === 'manager' ? 1 : 0,
      },
      props,
    );
    setStaffEmail('');
    setStaffName('');
    setRoleTier('staff');
  };

  const handleToggleRole = member => {
    if (!isOwner) return;
    const nextTier = member.role_tier === 'manager' ? 'staff' : 'manager';
    UpdateMerchantStaff(
      member.id,
      {
        role_tier: nextTier,
        role_title: nextTier === 'manager' ? 'Manager' : 'Cashier',
        can_manage_campaigns: nextTier === 'manager' ? 1 : 0,
      },
      props,
    );
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    const targetId = removeTarget.id;
    setRemoveTarget(null);
    await RemoveMerchantStaff(targetId, props);
  };

  const getStatusStyle = status => {
    if (status === 'accepted') return { color: t.success, label: 'ACTIVE' };
    if (status === 'declined') return { color: t.danger, label: 'DECLINED' };
    return { color: t.warning, label: 'PENDING CONSENT' };
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Business & Staff"
        subtitle={`MERCHANT SETTINGS • ${roleLabel}`}
        onBack={() => props.navigation.goBack()}
      />

      <KeyboardAwareContainer
        contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]}
        keyboardVerticalOffset={72}>
        {!merchant_profile ? (
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.sectionHeading, { color: t.gold }]}>
              NO BUSINESS REGISTERED YET
            </Text>
            <CustomButton
              title="Register Your Business"
              onPress={() => props.navigation.navigate('MerchantRegisterScreen')}
            />
          </View>
        ) : (
          <>
            <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.sectionHeading, { color: t.gold, marginBottom: 0 }]}>
                  BUSINESS PROFILE
                </Text>
                <View style={[styles.rolePill, { backgroundColor: t.goldFaint, borderColor: t.gold }]}>
                  <Text style={[styles.rolePillText, { color: t.gold }]}>{roleLabel}</Text>
                </View>
              </View>

              {!isOwner ? (
                <View style={[styles.infoBanner, { backgroundColor: t.goldFaint, borderColor: t.border }]}>
                  <Ionicons name="lock-closed-outline" size={16} color={t.gold} />
                  <Text style={[styles.infoBannerText, { color: t.textSecondary }]}>
                    Only the business owner can edit business details or manage staff.
                  </Text>
                </View>
              ) : null}

              <Text style={[styles.galleryLabel, { color: t.gold }]}>
                BUSINESS PHOTOS ({images.length}/10)
              </Text>
              {images.length === 0 ? (
                <View style={[styles.emptyGallery, { borderColor: t.border, backgroundColor: t.background }]}>
                  <Ionicons name="images-outline" size={26} color={t.textMuted} />
                  <Text style={[styles.emptyGalleryText, { color: t.textMuted }]}>
                    No business photos added yet. Add photos of your storefront, interior, or products.
                  </Text>
                </View>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.galleryScroll}>
                  {images.map((uri, idx) => (
                    <View key={`${uri}-${idx}`} style={styles.thumbWrap}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => setPreviewUri(uri)}>
                        <Image source={{ uri }} style={styles.thumbImg} />
                      </TouchableOpacity>
                      {idx === 0 ? (
                        <View style={[styles.coverTag, { backgroundColor: t.gold }]}>
                          <Text style={[styles.coverTagText, { color: t.white }]}>COVER</Text>
                        </View>
                      ) : null}
                      {isOwner ? (
                        <TouchableOpacity
                          style={[styles.removeImgBtn, { backgroundColor: t.danger }]}
                          onPress={() => handleRemoveImage(idx)}>
                          <Ionicons name="close" size={14} color="#FFFFFF" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ))}
                </ScrollView>
              )}

              {isOwner ? (
                <View style={styles.photoPickerRow}>
                  <TouchableOpacity
                    style={[styles.photoPickerBtn, { backgroundColor: t.goldFaint, borderColor: t.gold }]}
                    onPress={handlePickFromGallery}>
                    <Ionicons name="images-outline" size={16} color={t.gold} />
                    <Text style={[styles.photoPickerText, { color: t.gold }]}>Add from Gallery</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.photoPickerBtn, { backgroundColor: t.goldFaint, borderColor: t.gold }]}
                    onPress={handleTakePhoto}>
                    <Ionicons name="camera-outline" size={16} color={t.gold} />
                    <Text style={[styles.photoPickerText, { color: t.gold }]}>Take Photo</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <CustomInput
                label="Business Name"
                value={businessName}
                onChangeText={setBusinessName}
                editable={isOwner}
              />
              <Text style={[styles.cityLabel, { color: t.gold }]}>CITY (ALL INDIAN CITIES)</Text>
              <Dropdown
                disable={!isOwner}
                style={[styles.cityDropdown, { backgroundColor: t.background, borderColor: t.border }]}
                placeholderStyle={{ color: t.textMuted, fontSize: 14 }}
                selectedTextStyle={{ color: t.textWhite, fontSize: 14 }}
                inputSearchStyle={{ color: t.textWhite, borderColor: t.border, borderRadius: 8, fontSize: 14 }}
                containerStyle={{ backgroundColor: t.surface, borderColor: t.border }}
                itemTextStyle={{ color: t.textWhite, fontSize: 14 }}
                activeColor={t.goldFaint}
                search
                searchPlaceholder="Search Indian city..."
                onChangeText={handleCitySearch}
                data={(() => {
                  const opts = (cities_array || []).map(c => ({
                    label: `${c.name}${c.state && c.state !== 'India' ? `, ${c.state}` : ''}`,
                    value: c.name,
                    cityObj: c,
                  }));
                  if (city && !opts.some(o => o.value?.toLowerCase() === city.toLowerCase())) {
                    opts.unshift({ label: city, value: city, cityObj: null });
                  }
                  return opts;
                })()}
                labelField="label"
                valueField="value"
                value={city}
                placeholder="Select city..."
                onChange={item => {
                  setCity(item.value);
                  setAddress('');
                  setLandmark('');
                  setGooglePlaceId('');
                  setLatitude(item.cityObj?.latitude ?? null);
                  setLongitude(item.cityObj?.longitude ?? null);
                }}
              />
              <StoreAddressPicker
                address={address}
                landmark={landmark}
                city={city}
                latitude={latitude}
                longitude={longitude}
                googlePlaceId={googlePlaceId}
                addressSource={addressSource}
                disabled={!isOwner}
                onChange={loc => {
                  setAddress(loc.address ?? '');
                  setLandmark(loc.landmark ?? '');
                  setCity(loc.city ?? '');
                  setLatitude(loc.latitude ?? null);
                  setLongitude(loc.longitude ?? null);
                  setGooglePlaceId(loc.google_place_id ?? '');
                  setAddressSource(loc.address_source ?? 'openstreetmap');
                }}
              />
              <CustomInput
                label="Contact Number"
                value={contactNumber}
                onChangeText={setContactNumber}
                keyboardType="phone-pad"
                editable={isOwner}
              />
              <CustomInput
                label="Opening Hours"
                value={openingHours}
                onChangeText={setOpeningHours}
                placeholder="e.g. Mon–Sun: 10:00 AM – 10:00 PM"
                editable={isOwner}
              />
              <CustomInput
                label="Price Range"
                value={priceRange}
                onChangeText={setPriceRange}
                placeholder="e.g. ₹₹ • ₹800 for two"
                editable={isOwner}
              />
              <CustomInput
                label="Website"
                value={website}
                onChangeText={setWebsite}
                placeholder="https://yourbusiness.com"
                autoCapitalize="none"
                editable={isOwner}
              />
              <CustomInput
                label="Highlights & Amenities (separate with •)"
                value={highlights}
                onChangeText={setHighlights}
                placeholder="e.g. Outdoor seating • Free Wi-Fi • Pet-friendly"
                editable={isOwner}
              />
              <CustomInput
                label="About Your Business"
                value={description}
                onChangeText={setDescription}
                placeholder="Share your story, specialties, and what makes your place unique..."
                multiline
                numberOfLines={4}
                editable={isOwner}
              />
              {isOwner ? (
                <CustomButton
                  title="Update Business Profile"
                  onPress={handleSaveProfile}
                  loading={update_profile_loading}
                />
              ) : null}
            </View>

            <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
              <Text style={[styles.sectionHeading, { color: t.gold }]}>
                TEAM & STAFF ACCOUNTS
              </Text>

              {(staff_array || []).length === 0 ? (
                <Text style={[styles.emptyStaff, { color: t.textMuted }]}>
                  No staff members invited yet.
                </Text>
              ) : (
                (staff_array || []).map(s => {
                  const statusMeta = getStatusStyle(s.status);
                  const isManager = s.role_tier === 'manager';
                  return (
                    <View
                      key={s.id}
                      style={[styles.staffRow, { borderBottomColor: t.border }]}>
                      <View style={styles.staffTopRow}>
                        <View style={styles.staffInfo}>
                          <Text style={[styles.staffName, { color: t.textWhite }]}>
                            {s.staff_name}
                          </Text>
                          <Text style={[styles.staffEmail, { color: t.textMuted }]}>
                            {s.email}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusBadge,
                            { borderColor: statusMeta.color },
                          ]}>
                          <Text
                            style={[styles.statusBadgeText, { color: statusMeta.color }]}>
                            {statusMeta.label}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.permRow}>
                        <View
                          style={[
                            styles.tierBadge,
                            {
                              backgroundColor: isManager ? t.goldFaint : t.surfaceLight,
                              borderColor: isManager ? t.gold : t.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.tierText,
                              { color: isManager ? t.gold : t.textSecondary },
                            ]}>
                            {isManager ? 'MANAGER' : 'STAFF'} • {s.role_title}
                          </Text>
                        </View>
                        <Text style={[styles.permText, { color: t.textSecondary }]}>
                          {isManager ? 'QR Scan + Campaigns' : 'QR Scan Only'}
                        </Text>
                      </View>

                      {isOwner ? (
                        <View style={styles.staffActions}>
                          {s.status === 'accepted' ? (
                            <TouchableOpacity
                              style={[
                                styles.smallActionBtn,
                                { borderColor: t.gold, backgroundColor: t.goldFaint },
                              ]}
                              disabled={update_staff_loading}
                              onPress={() => handleToggleRole(s)}>
                              <Ionicons name="swap-horizontal-outline" size={14} color={t.gold} />
                              <Text style={[styles.smallActionText, { color: t.gold }]}>
                                {isManager ? 'Make Cashier' : 'Make Manager'}
                              </Text>
                            </TouchableOpacity>
                          ) : null}

                          <TouchableOpacity
                            style={[
                              styles.smallActionBtn,
                              { borderColor: t.danger },
                            ]}
                            disabled={remove_staff_loading}
                            onPress={() => setRemoveTarget(s)}>
                            <Ionicons name="trash-outline" size={14} color={t.danger} />
                            <Text style={[styles.smallActionText, { color: t.danger }]}>
                              {s.status === 'pending' ? 'Cancel Invite' : 'Remove'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                    </View>
                  );
                })
              )}

              {isOwner ? (
                <View style={[styles.inviteBox, { borderTopColor: t.border }]}>
                  <Text style={[styles.inviteHeading, { color: t.textWhite }]}>
                    Invite Staff Member
                  </Text>
                  <Text style={[styles.inviteSub, { color: t.textMuted }]}>
                    The user will receive an invitation and must accept before gaining access.
                  </Text>

                  <CustomInput
                    label="Staff Member Name"
                    placeholder="e.g. Priya Sharma"
                    value={staffName}
                    onChangeText={setStaffName}
                    style={styles.staffInput}
                  />
                  <CustomInput
                    label="Registered User Email"
                    placeholder="staff@example.com"
                    value={staffEmail}
                    onChangeText={setStaffEmail}
                    autoCapitalize="none"
                  />

                  <Text style={[styles.roleSelectLabel, { color: t.textSecondary }]}>
                    Select Role & Permissions
                  </Text>
                  <View style={styles.roleSelectorRow}>
                    <TouchableOpacity
                      style={[
                        styles.roleOption,
                        {
                          borderColor: roleTier === 'staff' ? t.gold : t.border,
                          backgroundColor: roleTier === 'staff' ? t.goldFaint : 'transparent',
                        },
                      ]}
                      onPress={() => setRoleTier('staff')}>
                      <Text
                        style={[
                          styles.roleOptionTitle,
                          { color: roleTier === 'staff' ? t.gold : t.textWhite },
                        ]}>
                        Staff / Cashier
                      </Text>
                      <Text style={[styles.roleOptionSub, { color: t.textMuted }]}>
                        Scan & redeem QR only
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.roleOption,
                        {
                          borderColor: roleTier === 'manager' ? t.gold : t.border,
                          backgroundColor: roleTier === 'manager' ? t.goldFaint : 'transparent',
                        },
                      ]}
                      onPress={() => setRoleTier('manager')}>
                      <Text
                        style={[
                          styles.roleOptionTitle,
                          { color: roleTier === 'manager' ? t.gold : t.textWhite },
                        ]}>
                        Manager
                      </Text>
                      <Text style={[styles.roleOptionSub, { color: t.textMuted }]}>
                        QR + Issue & edit coupons
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <CustomButton
                    title="Send Staff Invitation"
                    variant="outline"
                    icon="mail-outline"
                    onPress={handleInviteStaff}
                    loading={add_staff_loading}
                  />
                </View>
              ) : null}
            </View>
          </>
        )}
      </KeyboardAwareContainer>

      {/* Fullscreen Photo Preview Modal */}
      <Modal visible={Boolean(previewUri)} transparent animationType="fade">
        <View style={[styles.previewOverlay, { backgroundColor: t.overlay }]}>
          <TouchableOpacity
            style={styles.previewClose}
            onPress={() => setPreviewUri(null)}>
            <Ionicons name="close-circle" size={34} color="#FFFFFF" />
          </TouchableOpacity>
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={styles.previewImg}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>

      {/* Remove Staff Confirmation Modal */}
      <Modal visible={Boolean(removeTarget)} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.danger }]}>
              {removeTarget?.status === 'pending'
                ? 'Cancel Staff Invitation?'
                : 'Remove Staff Member?'}
            </Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
              {removeTarget?.status === 'pending'
                ? `Cancel the pending invitation for ${removeTarget?.staff_name}?`
                : `${removeTarget?.staff_name} (${removeTarget?.email}) will lose all merchant access immediately.`}
            </Text>
            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setRemoveTarget(null)}
                style={styles.modalBtn}
              />
              <CustomButton
                title={removeTarget?.status === 'pending' ? 'Cancel Invite' : 'Remove'}
                variant="danger"
                onPress={handleConfirmRemove}
                loading={remove_staff_loading}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default MerchantSettingsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  card: {
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  rolePill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  rolePillText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  infoBannerText: { flex: 1, fontSize: 12, lineHeight: 16 },
  emptyStaff: { fontSize: 13, marginBottom: 8 },
  staffRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  staffTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  staffInfo: { flex: 1 },
  staffName: { fontSize: 15, fontWeight: '700' },
  staffEmail: { fontSize: 12, marginTop: 2 },
  statusBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  tierBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tierText: { fontSize: 11, fontWeight: '700' },
  permText: { fontSize: 12 },
  staffActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smallActionText: { fontSize: 12, fontWeight: '700' },
  inviteBox: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  inviteHeading: { fontSize: 15, fontWeight: '800' },
  inviteSub: { fontSize: 12, marginTop: 3, marginBottom: 6, lineHeight: 17 },
  staffInput: { marginTop: 8 },
  cityLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  cityDropdown: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
  },
  roleSelectLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8 },
  roleSelectorRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  roleOption: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  roleOptionTitle: { fontSize: 13, fontWeight: '800' },
  roleOptionSub: { fontSize: 11, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  modalSub: { fontSize: 14, marginBottom: 18, lineHeight: 20 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
  galleryLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  emptyGallery: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  emptyGalleryText: { fontSize: 12, textAlign: 'center', lineHeight: 17 },
  galleryScroll: { gap: 10, paddingVertical: 4, marginBottom: 10 },
  thumbWrap: { position: 'relative' },
  thumbImg: { width: 104, height: 84, borderRadius: 8 },
  coverTag: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  coverTagText: { fontSize: 9, fontWeight: '800' },
  removeImgBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoPickerRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  photoPickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  photoPickerText: { fontSize: 12, fontWeight: '700' },
  previewOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  previewClose: { position: 'absolute', top: 44, right: 20, zIndex: 10 },
  previewImg: { width: '100%', height: '75%' },
});
