import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Share as RNShare,
  Platform,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import QRCode from 'react-native-qrcode-svg';
import Svg, { G, Path, Circle, Mask, Rect, Text as SvgText } from 'react-native-svg';
import QRCodeCore from 'qrcode';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import { useCouponContext } from '../../context/coupon_context';
import { useOfferContext } from '../../context/offer_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import Loader from '../../Component/Loader';
import colors from '../../Utils/colors';
import { formatCurrency, formatDate } from '../../Utils/validation';

const buildQrSvgPath = (payload, boxSize) => {
  if (!payload) return '';
  try {
    const qr = QRCodeCore.create(String(payload), { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const data = qr.modules.data;
    const cell = boxSize / size;
    let d = '';
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        if (data[row * size + col]) {
          const x = (col * cell).toFixed(2);
          const y = (row * cell).toFixed(2);
          const w = cell.toFixed(2);
          d += `M${x},${y}h${w}v${w}h-${w}z`;
        }
      }
    }
    return d;
  } catch (_e) {
    return '';
  }
};

const clipText = (str, max) => {
  const s = String(str || '').trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const CouponQRScreen = props => {
  const couponId = props?.route?.params?.couponId || props?.route?.params?.coupon?.id;
  const fallbackCoupon = props?.route?.params?.coupon;
  const { FetchCouponDetail, selected_coupon, coupon_detail_loading } = useCouponContext();
  const { ReportOffer, report_loading } = useOfferContext();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const qrRef = useRef(null);
  const shareCardRef = useRef(null);
  const [sharing, setSharing] = useState(false);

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

  const qrVectorPath = useMemo(
    () => (isActive && coupon?.qr_payload ? buildQrSvgPath(coupon.qr_payload, 336) : ''),
    [isActive, coupon?.qr_payload],
  );

  const handleShareCoupon = () => {
    if (!coupon?.coupon_code || sharing) return;
    triggerSelectionHaptic();
    const partnerName = coupon?.business_name || 'a Localji Partner';
    const offerLine = coupon?.offer_title ? `\n✨ ${coupon.offer_title}` : '';
    const message = `🎉 Check out this awesome deal on Localji! 🧡\n\n💥 ${discountLabel} at ${partnerName}${offerLine}\n🎟️ Coupon Code: ${coupon.coupon_code}\n\n📲 Show this pass at checkout & save big with Localji!`;

    const exportSvg = shareCardRef.current?.toDataURL
      ? shareCardRef.current
      : qrRef.current?.toDataURL
      ? qrRef.current
      : null;

    if (isActive && exportSvg) {
      setSharing(true);
      exportSvg.toDataURL(async base64Data => {
        try {
          const cleanBase64 = String(base64Data || '').replace(/^data:image\/\w+;base64,/, '');
          const filePath = `${RNFS.CachesDirectoryPath}/localji-pass-${coupon.id || 'qr'}.png`;
          await RNFS.writeFile(filePath, cleanBase64, 'base64');
          const fileUrl = Platform.OS === 'android' ? `file://${filePath}` : filePath;
          await Share.open({
            title: 'Share Localji QR Pass',
            message,
            url: fileUrl,
            type: 'image/png',
            failOnCancel: false,
          });
        } catch (_err) {
          RNShare.share({ message }).catch(() => {});
        } finally {
          setSharing(false);
        }
      });
      return;
    }

    RNShare.share({ message }).catch(() => {});
  };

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
                    getRef={ref => {
                      qrRef.current = ref;
                    }}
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
                onPress={handleShareCoupon}
                style={styles.shareRow}>
                <Text selectable style={[styles.couponId, { color: t.textWhite }]}>
                  Coupon ID: {coupon?.coupon_code}
                </Text>
                {coupon?.coupon_code ? (
                  <Ionicons name="share-social-outline" size={16} color={t.gold} />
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

            {isActive && coupon?.coupon_code ? (
              <CustomButton
                title="Share QR & Coupon Code"
                variant="outline"
                icon="share-social-outline"
                loading={sharing}
                onPress={handleShareCoupon}
                style={styles.shareBtn}
              />
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                alignItems: 'flex-start',
                marginTop: 14,
                padding: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: t.border,
                backgroundColor: t.background,
              }}>
              <Ionicons name="shield-checkmark-outline" size={16} color={t.textMuted} style={{ marginTop: 1 }} />
              <Text style={{ flex: 1, fontSize: 11, lineHeight: 16, color: t.textMuted }}>
                Offers are provided and fulfilled solely by the participating merchant. Localji is a discovery platform and is not responsible for merchant refusal.
              </Text>
            </View>

            {coupon?.offer_id ? (
              <TouchableOpacity
                activeOpacity={0.75}
                disabled={report_loading}
                onPress={() => {
                  triggerSelectionHaptic();
                  ReportOffer(
                    {
                      offer_id: coupon.offer_id,
                      reason: 'Merchant refused discount at checkout',
                      details: `Coupon: ${coupon.coupon_code || ''}`,
                    },
                    props,
                  );
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  marginTop: 12,
                  paddingVertical: 8,
                }}>
                <Ionicons name="flag-outline" size={15} color={t.danger} />
                <Text style={{ color: t.danger, fontSize: 13, fontWeight: '700' }}>
                  {report_loading ? 'Submitting Report...' : 'Report Merchant Refusal'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </ScrollView>
      )}

      {/* Off-screen high-resolution branded Localji QR pass rendered to PNG on Share */}
      {isActive && qrVectorPath ? (
        <View style={styles.offscreenWrap} pointerEvents="none" collapsable={false}>
          <Svg
            ref={shareCardRef}
            width={680}
            height={900}
            viewBox="0 0 680 900">
            <Rect x="0" y="0" width="680" height="900" fill="#0B0D12" />

            {/* Localji Logo + Wordmark */}
            <G transform="translate(245, 68)">
              <G transform="translate(0, 0) scale(0.58)">
                <G transform="translate(60 41) rotate(-12) translate(-52 -32)">
                  <Mask id="shareTicketMask">
                    <Rect x="0" y="0" width="104" height="64" rx="14" fill="#FFFFFF" />
                    <Circle cx="0" cy="32" r="10" fill="#000000" />
                    <Circle cx="104" cy="32" r="10" fill="#000000" />
                  </Mask>
                  <Rect
                    x="0"
                    y="0"
                    width="104"
                    height="64"
                    rx="14"
                    fill="#FC8019"
                    mask="url(#shareTicketMask)"
                  />
                  <Path
                    d="M52 12 C42.6 12 35 19.6 35 29 C35 41.2 52 54 52 54 C52 54 69 41.2 69 29 C69 19.6 61.4 12 52 12 Z"
                    fill="#FFFFFF"
                  />
                  <Circle cx="52" cy="28" r="6.5" fill="#FC8019" />
                </G>
              </G>
              <SvgText
                x="78"
                y="34"
                fill="#FC8019"
                fontSize="30"
                fontWeight="900">
                Localji
              </SvgText>
            </G>

            {/* Discount Badge */}
            <Rect x="220" y="148" width="240" height="44" rx="22" fill="#FC8019" />
            <SvgText
              x="340"
              y="177"
              fill="#FFFFFF"
              fontSize="20"
              fontWeight="900"
              textAnchor="middle">
              {discountLabel}
            </SvgText>

            {/* Offer Title & Merchant */}
            <SvgText
              x="340"
              y="238"
              fill="#F7F8FA"
              fontSize="24"
              fontWeight="800"
              textAnchor="middle">
              {clipText(coupon?.offer_title || 'Verified Local Offer', 34)}
            </SvgText>
            <SvgText
              x="340"
              y="274"
              fill="#FC8019"
              fontSize="18"
              fontWeight="700"
              textAnchor="middle">
              {clipText(coupon?.business_name || 'Localji Partner', 38)}
            </SvgText>

            {/* White QR Container */}
            <Rect x="140" y="316" width="400" height="400" rx="24" fill="#FFFFFF" />
            <G transform="translate(172, 348)">
              <Path d={qrVectorPath} fill="#14151A" />
            </G>

            {/* Coupon ID & Footer */}
            <SvgText
              x="340"
              y="778"
              fill="#F7F8FA"
              fontSize="21"
              fontWeight="800"
              letterSpacing="1.5"
              textAnchor="middle">
              {`COUPON ID: ${coupon?.coupon_code || ''}`}
            </SvgText>
            <SvgText
              x="340"
              y="814"
              fill="#8E94A4"
              fontSize="14"
              fontWeight="600"
              textAnchor="middle">
              {`Valid until ${formatDate(coupon?.expires_at)} • Show at checkout on Localji`}
            </SvgText>
          </Svg>
        </View>
      ) : null}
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
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  couponId: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  shareBtn: {
    marginTop: 16,
  },
  offscreenWrap: {
    position: 'absolute',
    left: -9999,
    top: 0,
    opacity: 0.01,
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
