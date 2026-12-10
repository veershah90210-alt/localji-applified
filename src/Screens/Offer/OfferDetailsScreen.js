import React, { useEffect, useState } from 'react';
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
import { useOfferContext } from '../../context/offer_context';
import { useCouponContext } from '../../context/coupon_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import CustomInput from '../../Component/CustomInput';
import Loader from '../../Component/Loader';
import colors from '../../Utils/colors';
import { formatCurrency, formatDate } from '../../Utils/validation';
import { getOfferImageUri } from '../../Utils/media';

const OfferDetailsScreen = props => {
  const offerId = props?.route?.params?.offerId || props?.route?.params?.offer?.id;
  const { selected_location } = useBasicContext();
  const {
    FetchOfferDetail,
    selected_offer,
    detail_loading,
    ToggleFavorite,
    ReportOffer,
    report_loading,
  } = useOfferContext();
  const { ClaimCoupon, claim_loading } = useCouponContext();

  const [reportModal, setReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading offer details');
  const [reportDetails, setReportDetails] = useState('');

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

  const handleGetCoupon = async () => {
    if (!offer?.campaign_id) return;
    const claimed = await ClaimCoupon(offer.campaign_id, props);
    if (claimed) {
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

  const alreadyClaimed =
    offer?.user_claimed_count >= (offer?.per_user_limit || 1);
  const soldOut = (offer?.remaining_coupons || 0) <= 0;

  return (
    <LinearGradient colors={colors.gradient} style={styles.container}>
      <StatusBar backgroundColor={colors.themecolor} barStyle="light-content" />
      <CustomHeader
        title="Offer Details"
        subtitle="LOCALJI COUPON"
        onBack={() => props.navigation.goBack()}
        rightIcon={offer?.is_favorite ? 'heart' : 'heart-outline'}
        onRightPress={() => offer && ToggleFavorite(offer.id, props)}
      />

      {detail_loading || !offer ? (
        <Loader />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.heroCard}>
            <View style={styles.heroImageWrap}>
              <Image
                source={{ uri: getOfferImageUri(offer) }}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <View style={styles.badgeRow}>
                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>{discountLabel}</Text>
                </View>
                <View style={styles.typeBadge}>
                  <Text style={styles.typeText}>LOCALJI IN-STORE</Text>
                </View>
              </View>
            </View>

            <View style={styles.heroBody}>
              <Text style={styles.title}>{offer.title}</Text>
              <TouchableOpacity
                onPress={() =>
                  props.navigation.navigate('MerchantProfileScreen', {
                    merchantId: offer.merchant_id,
                  })
                }>
                <Text style={styles.merchantLink}>
                  {offer.business_name} <Ionicons name="chevron-forward" size={14} />
                </Text>
              </TouchableOpacity>
              <Text style={styles.desc}>{offer.description}</Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.sectionHeading}>COUPON RULES & VALIDITY</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Minimum Purchase</Text>
              <Text style={styles.infoValue}>
                {formatCurrency(offer.min_purchase || 0)}
              </Text>
            </View>
            {offer.max_discount ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Maximum Discount</Text>
                <Text style={styles.infoValue}>{formatCurrency(offer.max_discount)}</Text>
              </View>
            ) : null}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Valid Period</Text>
              <Text style={styles.infoValue}>
                {formatDate(offer.valid_from)} - {formatDate(offer.valid_until)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Availability</Text>
              <Text style={[styles.infoValue, { color: soldOut ? colors.danger : colors.success }]}>
                {soldOut ? 'Sold Out' : `${offer.remaining_coupons} coupons left`}
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.sectionHeading}>MERCHANT LOCATION & CONTACT</Text>
            <View style={styles.locRow}>
              <Ionicons name="location-outline" size={18} color={colors.gold} />
              <Text style={styles.locText}>
                {offer.address}, {offer.city}
                {offer.distance_km !== null ? ` (${offer.distance_km} km away)` : ''}
              </Text>
            </View>
            <View style={styles.locRow}>
              <Ionicons name="call-outline" size={18} color={colors.gold} />
              <Text style={styles.locText}>{offer.contact_number}</Text>
            </View>
          </View>

          {offer.terms ? (
            <View style={styles.infoCard}>
              <Text style={styles.sectionHeading}>TERMS & CONDITIONS</Text>
              <Text style={styles.termsText}>{offer.terms}</Text>
            </View>
          ) : null}

          <CustomButton
            title={
              alreadyClaimed
                ? 'Already Claimed (Check Wallet)'
                : soldOut
                ? 'Coupons Sold Out'
                : 'Get Coupon'
            }
            onPress={
              alreadyClaimed
                ? () => props.navigation.navigate('WalletTab')
                : handleGetCoupon
            }
            loading={claim_loading}
            disabled={soldOut && !alreadyClaimed}
            icon="ticket-outline"
            style={styles.claimBtn}
          />

          <TouchableOpacity
            style={styles.reportBtn}
            onPress={() => setReportModal(true)}>
            <Ionicons name="flag-outline" size={16} color={colors.danger} />
            <Text style={styles.reportText}>Report this offer</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      <Modal visible={reportModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Report Offer</Text>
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
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default OfferDetailsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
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
});
