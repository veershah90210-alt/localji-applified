import React, { useState } from 'react';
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
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import colors from '../../Utils/colors';
import { requestCameraPermission, requestStoragePermission } from '../../Utils/permissions';
import { isNonEmpty, isValidMobile } from '../../Utils/validation';

const EditProfileScreen = props => {
  const { user_info, UpdateProfile, profile_loading } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;

  const [name, setName] = useState(user_info?.name || '');
  const [phone, setPhone] = useState(user_info?.phone || '');
  const [city, setCity] = useState(user_info?.city || 'Bengaluru');
  const [address, setAddress] = useState(user_info?.address || '');
  const [bio, setBio] = useState(user_info?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user_info?.avatar_url || '');

  const applyAsset = asset => {
    if (!asset) return;
    if (asset.base64) {
      const mime = asset.type || 'image/jpeg';
      setAvatarUrl(`data:${mime};base64,${asset.base64}`);
    } else if (asset.uri) {
      setAvatarUrl(asset.uri);
    }
  };

  const handlePickFromGallery = async () => {
    const granted = await requestStoragePermission();
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Permission Required',
        textBody: 'Storage permission is needed to choose a profile photo.',
      });
      return;
    }
    const res = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 600,
      maxHeight: 600,
      includeBase64: true,
      selectionLimit: 1,
    });
    applyAsset(res?.assets?.[0]);
  };

  const handleTakePhoto = async () => {
    const granted = await requestCameraPermission();
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Permission Required',
        textBody: 'Camera permission is needed to take a profile photo.',
      });
      return;
    }
    const res = await launchCamera({
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 600,
      maxHeight: 600,
      includeBase64: true,
    });
    applyAsset(res?.assets?.[0]);
  };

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
    UpdateProfile(
      {
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        address: address.trim(),
        bio: bio.trim(),
        avatar_url: avatarUrl,
      },
      props,
    );
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Edit Profile"
        subtitle="PERSONAL DETAILS"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={styles.scroll}
        keyboardVerticalOffset={72}>
        <View style={[styles.avatarCard, { backgroundColor: t.surface, borderColor: t.border }]}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: t.gold }]}>
              <Text style={[styles.avatarInitial, { color: t.white }]}>
                {(name || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.avatarActions}>
            <TouchableOpacity
              style={[styles.photoBtn, { backgroundColor: t.goldFaint, borderColor: t.gold }]}
              onPress={handlePickFromGallery}>
              <Ionicons name="images-outline" size={16} color={t.gold} />
              <Text style={[styles.photoBtnText, { color: t.gold }]}>Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.photoBtn, { backgroundColor: t.goldFaint, borderColor: t.gold }]}
              onPress={handleTakePhoto}>
              <Ionicons name="camera-outline" size={16} color={t.gold} />
              <Text style={[styles.photoBtnText, { color: t.gold }]}>Camera</Text>
            </TouchableOpacity>
            {avatarUrl ? (
              <TouchableOpacity
                style={[styles.photoBtn, { borderColor: t.danger }]}
                onPress={() => setAvatarUrl('')}>
                <Ionicons name="trash-outline" size={16} color={t.danger} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <CustomInput
            label="Full Name"
            value={name}
            onChangeText={setName}
            icon="person-outline"
            placeholder="Your full name"
          />
          <CustomInput
            label="Mobile Number"
            value={phone}
            onChangeText={setPhone}
            icon="call-outline"
            keyboardType="phone-pad"
            maxLength={10}
            placeholder="10-digit mobile number"
          />
          <CustomInput
            label="City"
            value={city}
            onChangeText={setCity}
            icon="location-outline"
            placeholder="e.g. Bengaluru"
          />
          <CustomInput
            label="Neighborhood / Address"
            value={address}
            onChangeText={setAddress}
            icon="home-outline"
            placeholder="e.g. Indiranagar, 100 Feet Road"
          />
          <CustomInput
            label="About / Bio"
            value={bio}
            onChangeText={setBio}
            icon="chatbubble-ellipses-outline"
            placeholder="Tell local businesses a bit about your deal preferences..."
            multiline
            numberOfLines={3}
          />
          <CustomButton
            title="Save Changes"
            onPress={handleSave}
            loading={profile_loading}
            icon="checkmark-circle-outline"
          />
        </View>
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default EditProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  avatarCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarImg: {
    width: 84,
    height: 84,
    borderRadius: 16,
    marginBottom: 12,
  },
  avatarPlaceholder: {
    width: 84,
    height: 84,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarInitial: { fontSize: 32, fontWeight: '900' },
  avatarActions: {
    flexDirection: 'row',
    gap: 10,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  photoBtnText: { fontSize: 12, fontWeight: '700' },
  card: {
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
  },
});
