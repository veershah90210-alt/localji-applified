import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { formatCurrency, formatDate } from '../Utils/validation';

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
    <TouchableOpacity
      style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}
      onPress={() => onPress && onPress(item)}
      activeOpacity={0.85}>
      <View style={styles.headerRow}>
        <View style={[styles.discountPill, { backgroundColor: t.gold }]}>
          <Text style={[styles.discountText, { color: t.onGold || '#101114' }]}>
            {discountLabel}
          </Text>
        </View>
        <View style={[styles.statusPill, { borderColor: statusColor, backgroundColor: t.background }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {status.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: t.textWhite }]}>{item?.offer_title}</Text>
      <Text style={[styles.merchant, { color: t.gold }]}>{item?.business_name}</Text>

      <View style={[styles.divider, { backgroundColor: t.border }]} />

      <View style={styles.metaRow}>
        <Text style={[styles.code, { color: t.textSecondary }]}>ID: {item?.coupon_code}</Text>
        <Text style={[styles.date, { color: t.textMuted }]}>
          {status === 'redeemed' && item?.redeemed_at
            ? `Redeemed: ${formatDate(item.redeemed_at)}`
            : `Expires: ${formatDate(item?.expires_at)}`}
        </Text>
      </View>

      {status === 'redeemed' && item?.actual_discount ? (
        <Text style={[styles.savedText, { color: t.success }]}>
          Saved {formatCurrency(item.actual_discount)} on {formatCurrency(item.purchase_amount)}
        </Text>
      ) : null}

      {status === 'active' ? (
        <View style={styles.qrHintRow}>
          <Ionicons name="qr-code-outline" size={16} color={t.gold} />
          <Text style={[styles.qrHintText, { color: t.textSecondary }]}>
            Tap to open QR code for in-store redemption
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

export default CouponCard;

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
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
    fontWeight: '900',
    fontSize: 12,
  },
  statusPill: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  merchant: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 3,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  code: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  date: {
    color: colors.textMuted,
    fontSize: 12,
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
    marginTop: 8,
  },
  qrHintText: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '600',
  },
});
