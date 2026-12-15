import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from './ScalePressable';
import colors from '../Utils/colors';
import { formatCurrency, formatDate } from '../Utils/validation';
import { fonts } from '../Utils/typography';

const CouponCard = ({ item, onPress }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const status = item?.status || 'active';
  const statusColor =
    status === 'active'
      ? t.success
      : status === 'redeemed'
      ? t.info
      : t.danger;

  const discountLabel =
    item?.discount_type === 'percentage'
      ? `${item.discount_value}% OFF`
      : `${formatCurrency(item?.discount_value)} OFF`;

  return (
    <ScalePressable
      style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}
      onPress={() => onPress && onPress(item)}
      scaleTo={0.97}>
      <View style={styles.headerRow}>
        <View style={[styles.discountPill, { backgroundColor: t.gold }]}>
          <Text style={styles.discountText}>
            {discountLabel}
          </Text>
        </View>
        <View style={[styles.statusPill, { borderColor: statusColor, backgroundColor: t.background }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {status.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: t.textWhite }]} numberOfLines={2} ellipsizeMode="tail">
        {item?.offer_title}
      </Text>
      <Text style={[styles.merchant, { color: t.textSecondary }]} numberOfLines={1} ellipsizeMode="tail">
        {item?.business_name}
      </Text>

      <View style={styles.perforatedDivider} />

      <View style={styles.metaRow}>
        <Text style={[styles.code, { color: t.textSecondary }]} numberOfLines={1} ellipsizeMode="tail">
          {item?.coupon_code} •{' '}
          {status === 'redeemed' && item?.redeemed_at
            ? `Used ${formatDate(item.redeemed_at)}`
            : `Valid till ${formatDate(item?.expires_at)}`}
        </Text>
      </View>

      {status === 'redeemed' && item?.actual_discount ? (
        <Text style={[styles.savedText, { color: t.success }]}>
          Saved {formatCurrency(item.actual_discount)} on {formatCurrency(item.purchase_amount)}
        </Text>
      ) : null}

      {status === 'active' ? (
        <View style={[styles.qrHintRow, { backgroundColor: t.goldFaint }]}>
          <Ionicons name="qr-code-outline" size={16} color={t.gold} />
          <Text style={[styles.qrHintText, { color: t.gold }]}>
            Redeem in-store
          </Text>
          <Ionicons name="chevron-forward" size={14} color={t.gold} style={styles.qrChevron} />
        </View>
      ) : null}
    </ScalePressable>
  );
};

export default CouponCard;

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#02060C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  discountPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  discountText: {
    fontFamily: fonts.display,
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  statusPill: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: {
    fontFamily: fonts.heading,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 16,
    fontWeight: '800',
  },
  merchant: {
    fontFamily: fonts.medium,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 3,
  },
  perforatedDivider: {
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 0.8,
    borderColor: '#E9E9EB',
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  code: {
    fontFamily: fonts.body,
    flexShrink: 1,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  savedText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  qrHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  qrHintText: {
    fontFamily: fonts.heading,
    fontSize: 12.5,
    fontWeight: '800',
  },
  qrChevron: {
    marginLeft: 'auto',
  },
});
