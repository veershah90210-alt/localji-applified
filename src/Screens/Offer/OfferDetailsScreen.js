import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, Modal, Linking, StatusBar, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useOfferContext } from '../../context/offer_context';
import { useCouponContext } from '../../context/coupon_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import CustomInput from '../../Component/CustomInput';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import Loader from '../../Component/Loader';
import LocaljiIcon from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';
import { formatCurrency, formatDate } from '../../Utils/validation';
import { getOfferImageUri } from '../../Utils/media';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../../Utils/haptics';

const OfferDetailsScreen = props => {
  const offerId = props?.route?.params?.offerId || props?.route?.params?.offer?.id;
  const { selected_location, theme } = useBasicContext();
  const t = theme || colors;
  const insets = useSafeAreaInsets();
  const {
    FetchOfferDetail,
    selected_offer,
    detail_loading,
    ReportOffer,
    report_loading,
  } = useOfferContext();
  const { ClaimCoupon, claim_loading, wallet } = useCouponContext();

  const [reportModal, setReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading offer details');
  const [reportDetails, setReportDetails] = useState('');
  const [justClaimed, setJustClaimed] = useState(false);
  const [claimedCoupon, setClaimedCoupon] = useState(null);

  useEffect(() => {
    if (offerId) {
      FetchOfferDetail(
        offerId,
        { lat: selected_location?.latitude, lng: selected_location?.longitude },
        props,
      );
    }
  }, [offerId]);

  const offer = selected_offer;

  const handleCallStore = async phone => {
    triggerSelectionHaptic();
    const cleaned = String(phone || '').replace(/[^\d+]/g, '');
    if (!cleaned) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Unavailable',
        textBody: 'Store phone number is not available.',
      });
      return;
    }
    try {
      await Linking.openURL(`tel:${cleaned}`);
    } catch (_err) {
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Cannot Place Call',
        textBody: 'Unable to open the phone dialer on this device.',
      });
    }
  };

  const handleGetCoupon = async () => {
    if (!offer?.campaign_id) return;
    triggerSelectionHaptic();
    const claimed = await ClaimCoupon(offer.campaign_id, props);
    if (claimed) {
      triggerSuccessHaptic();
      setJustClaimed(true);
      setClaimedCoupon(claimed);
      FetchOfferDetail(
        offerId,
        { lat: selected_location?.latitude, lng: selected_location?.longitude },
        props,
      );
      props.navigation.navigate('CouponQRScreen', { couponId: claimed.id, coupon: claimed });
    }
  };

  const handleReportSubmit = async () => {
    const ok = await ReportOffer(
      {
        offer_id: offer?.id,
        merchant_id: offer?.merchant_id,
        reason: reportReason,
        details: reportDetails,
      },
      props,
    );
    if (ok) {
      setReportModal(false);
      setReportDetails('');
    }
  };

  const discountLabel =
    offer?.discount_type === 'percentage'
      ? `${offer.discount_value}% OFF`
      : offer?.discount_value
      ? `${formatCurrency(offer.discount_value)} OFF`
      : 'SPECIAL OFFER';

  const matchCouponIn = list =>
    (list || []).find(
      c =>
        (offer?.campaign_id && String(c.campaign_id) === String(offer.campaign_id)) ||
        (offer?.id && String(c.offer_id) === String(offer.id)),
    );

  const serverCoupon = offer?.user_coupon || null;
  const matchedActive =
    claimedCoupon ||
    (serverCoupon?.status === 'active' ? serverCoupon : null) ||
    matchCouponIn(wallet?.active);
  const matchedRedeemed =
    (serverCoupon?.status === 'redeemed' ? serverCoupon : null) ||
    matchCouponIn(wallet?.redeemed);
  const matchedExpired =
    (serverCoupon?.status === 'expired' ? serverCoupon : null) ||
    matchCouponIn(wallet?.expired);

  const existingCoupon = matchedActive || matchedRedeemed || matchedExpired;
  const alreadyClaimed =
    justClaimed ||
    Boolean(existingCoupon) ||
    (offer?.user_claimed_count || 0) >= (offer?.per_user_limit || 1);
  const campaignUnavailable = !offer?.campaign_id && !alreadyClaimed;

  const handleViewPass = () => {
    triggerSelectionHaptic();
    if (existingCoupon?.id) {
      props.navigation.navigate('CouponQRScreen', {
        couponId: existingCoupon.id,
        coupon: existingCoupon,
      });
      return;
    }
    props.navigation.navigate('MainTab', { screen: 'WalletTab' });
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Deal Details"
        subtitle="VERIFIED LOCAL OFFER"
        onBack={() => props.navigation.goBack()}
      />

      {detail_loading || !offer ? (
        <Loader />
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 132 + insets.bottom }]}>
          <View style={[styles.heroCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <View style={[styles.heroImageWrap, { backgroundColor: t.surfaceLight }]}>
              <Image
                source={{ uri: getOfferImageUri(offer) }}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <View style={styles.badgeRow}>
                <View style={[styles.discountBadge, { backgroundColor: t.gold }]}>
                  <Text style={[styles.discountText, { color: t.onGold || '#101114' }]}>
                    {discountLabel}
                  </Text>
                </View>
                <View style={[styles.typeBadge, { backgroundColor: t.surface, borderColor: t.border }]}>
                  <Text style={[styles.typeText, { color: t.textWhite }]}>LOCALJI IN-STORE</Text>
                </View>
              </View>
            </View>

            <View style={styles.heroBody}>
              <Text style={[styles.title, { color: t.textWhite }]}>{offer.title}</Text>
              <TouchableOpacity
                onPress={() =>
                  props.navigation.navigate('MerchantProfileScreen', {
                    merchantId: offer.merchant_id,
                  })
                }>
                <Text style={[styles.merchantLink, { color: t.gold }]}>
                  {offer.business_name} <Ionicons name="chevron-forward" size={14} />
                </Text>
              </TouchableOpacity>
              <Text style={[styles.desc, { color: t.textSecondary }]}>{offer.description}</Text>
            </View>
          </View>

          <View style={[styles.infoCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.sectionHeading, { color: t.gold }]}>COUPON RULES & VALIDITY</Text>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: t.textMuted }]}>Minimum Purchase</Text>
              <Text style={[styles.infoValue, { color: t.textWhite }]}>
                {formatCurrency(offer.min_purchase || 0)}
              </Text>
            </View>
            {offer.max_discount ? (
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: t.textMuted }]}>Maximum Discount</Text>
                <Text style={[styles.infoValue, { color: t.textWhite }]}>
                  {formatCurrency(offer.max_discount)}
                </Text>
              </View>
            ) : null}
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: t.textMuted }]}>Valid Period</Text>
              <Text style={[styles.infoValue, { color: t.textWhite }]}>
                {formatDate(offer.valid_from)} - {formatDate(offer.valid_until)}
              </Text>
            </View>
          </View>

          <View style={[styles.infoCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.sectionHeading, { color: t.gold }]}>MERCHANT LOCATION & CONTACT</Text>
            <View style={styles.locRow}>
              <LocaljiIcon name="location" size={18} inkColor={t.textSecondary} accentColor={t.textSecondary} />
              <Text style={[styles.locText, { color: t.textSecondary }]}>
                {offer.address}
                {offer.city &&
                !String(offer.address || '')
                  .toLowerCase()
                  .includes(String(offer.city).toLowerCase())
                  ? `, ${offer.city}`
                  : ''}
                {offer.distance_km !== null ? ` (${offer.distance_km} km away)` : ''}
              </Text>
            </View>
            {offer.contact_number ? (
              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.locRow}
                onPress={() => handleCallStore(offer.contact_number)}>
                <LocaljiIcon name="call" size={18} inkColor={t.textSecondary} accentColor={t.textSecondary} />
                <Text style={[styles.locText, { color: t.textSecondary, flex: 1 }]}>
                  {offer.contact_number}
                </Text>
                <View style={[styles.callPill, { backgroundColor: t.surfaceLight, borderColor: t.border }]}>
                  <LocaljiIcon name="call" size={12} inkColor={t.textWhite} accentColor={t.textWhite} />
                  <Text style={[styles.callPillText, { color: t.textWhite }]}>Call Store</Text>
                </View>
              </TouchableOpacity>
            ) : null}
          </View>

          {offer.terms ? (
            <View style={[styles.infoCard, { backgroundColor: t.surface, borderColor: t.border }]}>
              <Text style={[styles.sectionHeading, { color: t.gold }]}>TERMS & CONDITIONS</Text>
              <Text style={[styles.termsText, { color: t.textSecondary }]}>{offer.terms}</Text>
            </View>
          ) : null}

          <View
            style={[
              styles.infoCard,
              {
                backgroundColor: t.surface,
                borderColor: t.border,
                flexDirection: 'row',
                gap: 10,
                alignItems: 'flex-start',
              },
            ]}>
            <Ionicons name="shield-checkmark-outline" size={18} color={t.textMuted} style={{ marginTop: 1 }} />
            <Text style={[styles.termsText, { color: t.textMuted, flex: 1, fontSize: 12, lineHeight: 17 }]}>
              Offers are provided and fulfilled solely by the participating merchant. Localji is a discovery platform and is not responsible if a merchant refuses an offer.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.reportBtn}
            onPress={() => setReportModal(true)}>
            <Ionicons name="flag-outline" size={16} color={t.danger} />
            <Text style={[styles.reportText, { color: t.danger }]}>Report this offer</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {!detail_loading && offer ? (
        <View
          style={[
            styles.stickyBar,
            {
              backgroundColor: t.surface,
              borderTopColor: t.border,
              paddingBottom: Math.max(insets.bottom + 16, 28),
            },
          ]}>
          <CustomButton
            title={
              matchedRedeemed
                ? 'Already Redeemed • View Receipt'
                : matchedExpired
                ? 'Offer Expired • View Details'
                : alreadyClaimed
                ? 'Already in Saved • View Pass'
                : campaignUnavailable
                ? 'Offer Currently Unavailable'
                : 'Claim This Deal'
            }
            onPress={alreadyClaimed ? handleViewPass : handleGetCoupon}
            loading={claim_loading}
            disabled={campaignUnavailable}
            icon={
              matchedRedeemed
                ? 'checkmark-circle-outline'
                : alreadyClaimed
                ? 'qr-code-outline'
                : 'ticket-outline'
            }
          />
        </View>
      ) : null}

      <Modal visible={reportModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <KeyboardAwareContainer
            inModal
            contentContainerStyle={styles.modalScrollCenter}>
            <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>Report Offer</Text>
            <CustomInput
              label="Reason"
              value={reportReason}
              onChangeText={setReportReason}
              placeholder="Reason for reporting"
            />
            <CustomInput
              label="Additional Details"
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Describe the issue..."
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setReportModal(false)}
                style={styles.modalBtn}
              />
              <CustomButton
                title="Submit"
                variant="danger"
                onPress={handleReportSubmit}
                loading={report_loading}
                style={styles.modalBtn}
              />
            </View>
            </View>
          </KeyboardAwareContainer>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default OfferDetailsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  heroImageWrap: {
    height: 190,
    width: '100%',
    backgroundColor: colors.themecolor,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroBody: {
    padding: 16,
  },
  badgeRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  discountBadge: {
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  discountText: {
    color: colors.themecolor,
    fontWeight: '900',
    fontSize: 13,
  },
  typeBadge: {
    backgroundColor: colors.goldFaint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  typeText: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  merchantLink: {
    color: colors.gold,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  desc: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  sectionHeading: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  infoLabel: {
    color: colors.textMuted,
    fontSize: 13,
  },
  infoValue: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  locText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  termsText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  claimBtn: {
    marginTop: 6,
  },
  reportBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
  },
  reportText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  modalScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalBtn: {
    flex: 1,
  },
  callPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  callPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
