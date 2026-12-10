import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Modal,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useOfferContext } from '../../context/offer_context';
import { useAdminContext } from '../../context/admin_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import BrandOfferCard from '../../Component/BrandOfferCard';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const AdminBrandOffersScreen = props => {
  const { FetchBrandOffers, brand_offers_array, brand_offers_loading } =
    useOfferContext();
  const { SaveBrandOffer, brand_offer_save_loading } = useAdminContext();
  const { theme } = useBasicContext();
  const t = theme || colors;

  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [brandName, setBrandName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [redemptionUrl, setRedemptionUrl] = useState('');

  useFocusEffect(
    useCallback(() => {
      FetchBrandOffers();
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchBrandOffers();
    setRefreshing(false);
  };

  const handleSave = async () => {
    if (!brandName.trim() || !title.trim() || !redemptionUrl.trim()) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Incomplete Information',
        textBody: 'Brand name, title, and official redemption URL are required.',
      });
      return;
    }
    const ok = await SaveBrandOffer(
      {
        brand_name: brandName.trim(),
        title: title.trim(),
        description: description.trim(),
        coupon_code: couponCode.trim(),
        redemption_url: redemptionUrl.trim(),
        valid_from: new Date().toISOString(),
        valid_until: new Date(Date.now() + 30 * 86400000).toISOString(),
      },
      null,
      props,
    );
    if (ok) {
      setModalVisible(false);
      setBrandName('');
      setTitle('');
      setDescription('');
      setCouponCode('');
      setRedemptionUrl('');
      FetchBrandOffers();
    }
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Brand Offers"
        subtitle="EXTERNAL OFFICIAL DEALS"
        rightIcon="add"
        onRightPress={() => setModalVisible(true)}
      />

      {brand_offers_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={brand_offers_array}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[t.gold]}
              tintColor={t.gold}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="globe-outline"
              title="No Brand Offers"
              subtitle="Add publicly available offers from brands like Amazon, Swiggy, or Myntra."
            />
          }
          renderItem={({ item }) => (
            <BrandOfferCard
              item={item}
              onPress={brandOffer =>
                props.navigation.navigate('BrandOfferDetailsScreen', { brandOffer })
              }
            />
          )}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <KeyboardAwareContainer
            inModal
            contentContainerStyle={styles.modalScrollCenter}>
            <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>
              Add External Brand Offer
            </Text>
            <CustomInput
              label="Brand Name"
              value={brandName}
              onChangeText={setBrandName}
            />
            <CustomInput
              label="Offer Title"
              value={title}
              onChangeText={setTitle}
            />
            <CustomInput
              label="Coupon Code (Optional)"
              value={couponCode}
              onChangeText={setCouponCode}
              autoCapitalize="characters"
            />
            <CustomInput
              label="Official Redemption URL"
              value={redemptionUrl}
              onChangeText={setRedemptionUrl}
              autoCapitalize="none"
            />
            <CustomInput
              label="Description"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
            />
            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setModalVisible(false)}
                style={styles.halfBtn}
              />
              <CustomButton
                title="Save"
                onPress={handleSave}
                loading={brand_offer_save_loading}
                style={styles.halfBtn}
              />
            </View>
            </View>
          </KeyboardAwareContainer>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default AdminBrandOffersScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 100, flexGrow: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  modalScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.white, fontSize: 18, fontWeight: '800', marginBottom: 12 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  halfBtn: { flex: 1 },
});
