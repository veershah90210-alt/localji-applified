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
      ? colors.success
      : status === 'redeemed'
      ? colors.info
      : colors.danger;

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
        <View style={styles.discountPill}>
          <Text style={styles.discountText}>{discountLabel}</Text>
        </View>
        <View style={[styles.statusPill, { borderColor: statusColor }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {status.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: t.textWhite }]}>{item?.offer_title}</Text>
      <Text style={[styles.merchant, { color: t.gold }]}>{item?.business_name}</Text>

      <View style={styles.divider} />

      <View style={styles.metaRow}>
        <Text style={[styles.code, { color: t.textSecondary }]}>ID: {item?.coupon_code}</Text>
        <Text style={[styles.date, { color: t.textMuted }]}>
          {status === 'redeemed' && item?.redeemed_at
            ? `Redeemed: ${formatDate(item.redeemed_at)}`
            : `Expires: ${formatDate(item?.expires_at)}`}
        </Text>
      </View>

      {status === 'redeemed' && item?.actual_discount ? (
        <Text style={styles.savedText}>
          Saved {formatCurrency(item.actual_discount)} on {formatCurrency(item.purchase_amount)}
        </Text>
      ) : null}

      {status === 'active' ? (
        <View style={styles.qrHintRow}>
          <Ionicons name="qr-code-outline" size={16} color={colors.gold} />
          <Text style={styles.qrHintText}>Tap to open QR code for in-store redemption</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

export default CouponCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  discountPill: {
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  discountText: {
    color: colors.themecolor,
    fontWeight: '900',
    fontSize: 12,
  },
  statusPill: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  merchant: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(212, 165, 116, 0.2)',
    marginVertical: 10,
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
