import React, { useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Share, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import QRCode from 'react-native-qrcode-svg';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import { useCouponContext } from '../../context/coupon_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import Loader from '../../Component/Loader';
import colors from '../../Utils/colors';
import { formatCurrency, formatDate } from '../../Utils/validation';

const CouponQRScreen = props => {
  const couponId = props?.route?.params?.couponId || props?.route?.params?.coupon?.id;
  const fallbackCoupon = props?.route?.params?.coupon;
  const { FetchCouponDetail, selected_coupon, coupon_detail_loading } = useCouponContext();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;

  useFocusEffect(
    useCallback(() => {
      if (couponId) {
        FetchCouponDetail(couponId, props);
      }
    }, [couponId]),
  );

  const coupon = selected_coupon || fallbackCoupon;
  const isActive = coupon?.status === 'active';

  const discountLabel =
    coupon?.discount_type === 'percentage'
      ? `${coupon.discount_value}% OFF`
      : `${formatCurrency(coupon?.discount_value)} OFF`;

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="QR Pass"
        subtitle="SHOW AT CHECKOUT"
        onBack={() => props.navigation.goBack()}
      />

      {coupon_detail_loading && !coupon ? (
        <Loader />
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]}
          showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
            <View style={[styles.discountBadge, { backgroundColor: t.gold }]}>
              <Text style={[styles.discountText, { color: t.white }]}>{discountLabel}</Text>
            </View>
            <Text style={[styles.title, { color: t.textWhite }]}>{coupon?.offer_title}</Text>
            <Text style={[styles.merchant, { color: t.gold }]}>{coupon?.business_name}</Text>

            <View style={styles.qrContainer}>
              {isActive && coupon?.qr_payload ? (
                <View style={styles.qrBox}>
                  <QRCode
                    value={coupon.qr_payload}
                    size={190}
                    backgroundColor="#FFFFFF"
                    color="#1a1a1a"
                  />
                </View>
              ) : (
                <View style={[styles.inactiveQrBox, { backgroundColor: t.surfaceLight, borderColor: t.border }]}>
                  <Text style={[styles.inactiveText, { color: t.danger }]}>
                    {coupon?.status === 'redeemed' ? 'REDEEMED' : 'EXPIRED'}
                  </Text>
                </View>
              )}
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  if (!coupon?.coupon_code) return;
                  triggerSelectionHaptic();
                  Share.share({
                    message: `My Localji coupon for ${coupon?.business_name}: ${coupon.coupon_code}`,
                  }).catch(() => {});
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text selectable style={[styles.couponId, { color: t.textWhite }]}>
                  Coupon ID: {coupon?.coupon_code}
                </Text>
                {coupon?.coupon_code ? (
                  <Ionicons name="share-outline" size={16} color={t.gold} />
                ) : null}
              </TouchableOpacity>
              <Text style={[styles.securityNote, { color: t.textMuted }]}>
                Show this pass at the counter for instant verification — zero hassle, zero paper.
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: t.border }]} />

            <View style={styles.row}>
              <Text style={[styles.label, { color: t.textMuted }]}>Status</Text>
              <Text
                style={[
                  styles.value,
                  {
                    color:
                      coupon?.status === 'active'
                        ? t.success
                        : coupon?.status === 'redeemed'
                        ? t.info
                        : t.danger,
                  },
                ]}>
                {(coupon?.status || '').toUpperCase()}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.label, { color: t.textMuted }]}>Min. Purchase</Text>
              <Text style={[styles.value, { color: t.textWhite }]}>
                {formatCurrency(coupon?.min_purchase || 0)}
              </Text>
            </View>
            {coupon?.max_discount ? (
              <View style={styles.row}>
                <Text style={[styles.label, { color: t.textMuted }]}>Max. Discount</Text>
                <Text style={[styles.value, { color: t.textWhite }]}>
                  {formatCurrency(coupon.max_discount)}
                </Text>
              </View>
            ) : null}
            <View style={styles.row}>
              <Text style={[styles.label, { color: t.textMuted }]}>Claimed On</Text>
              <Text style={[styles.value, { color: t.textWhite }]}>
                {formatDate(coupon?.issued_at)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={[styles.label, { color: t.textMuted }]}>Expires On</Text>
              <Text style={[styles.value, { color: t.textWhite }]}>
                {formatDate(coupon?.expires_at)}
              </Text>
            </View>

            {coupon?.status === 'redeemed' ? (
              <>
                <View style={[styles.divider, { backgroundColor: t.border }]} />
                <View style={styles.row}>
                  <Text style={[styles.label, { color: t.textMuted }]}>Purchase Amount</Text>
                  <Text style={[styles.value, { color: t.textWhite }]}>
                    {formatCurrency(coupon.purchase_amount)}
                  </Text>
                </View>
                <View style={styles.row}>
                  <Text style={[styles.label, { color: t.textMuted }]}>Actual Savings</Text>
                  <Text style={[styles.value, { color: t.success }]}>
                    {formatCurrency(coupon.actual_discount)}
                  </Text>
                </View>
              </>
            ) : null}
          </View>
        </ScrollView>
      )}
    </LinearGradient>
  );
};

export default CouponQRScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  discountBadge: {
    alignSelf: 'center',
    backgroundColor: colors.gold,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 10,
    marginBottom: 10,
  },
  discountText: {
    color: colors.themecolor,
    fontWeight: '900',
    fontSize: 13,
  },
  title: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  merchant: {
    color: colors.gold,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  qrContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  qrBox: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  inactiveQrBox: {
    width: 190,
    height: 190,
    borderRadius: 10,
    backgroundColor: colors.themecolor,
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inactiveText: {
    color: colors.gold,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
  },
  couponId: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 14,
    letterSpacing: 1,
  },
  securityNote: {
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(212, 165, 116, 0.2)',
    marginVertical: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  label: { color: colors.textMuted, fontSize: 13 },
  value: { color: colors.white, fontSize: 13, fontWeight: '700' },
});
