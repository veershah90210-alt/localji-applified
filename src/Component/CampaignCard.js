import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { formatCurrency, formatDate } from '../Utils/validation';

const CampaignCard = ({ item, onEdit, onToggleStatus, canManage = true }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const isActive = item?.status === 'active';
  const discountLabel =
    item?.discount_type === 'percentage'
      ? `${item.discount_value}% OFF`
      : `${formatCurrency(item?.discount_value)} OFF`;

  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.topRow}>
        <View style={[styles.discountBadge, { backgroundColor: t.gold }]}>
          <Text style={[styles.discountText, { color: t.onGold || '#101114' }]}>
            {discountLabel}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { borderColor: isActive ? t.success : t.warning },
          ]}>
          <Text
            style={[
              styles.statusText,
              { color: isActive ? t.success : t.warning },
            ]}>
            {(item?.status || 'draft').toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={[styles.title, { color: t.textWhite }]}>{item?.title}</Text>
      <Text style={[styles.meta, { color: t.textSecondary }]}>
        Min Order: {formatCurrency(item?.min_purchase || 0)}
        {item?.max_discount ? ` • Max: ${formatCurrency(item.max_discount)}` : ''}
      </Text>

      <View style={[styles.statsRow, { borderTopColor: t.border }]}>
        <Text style={[styles.statText, { color: t.gold }]}>
          {item?.total_limit > 0
            ? `Claimed: ${item?.issued_count || 0} / ${item.total_limit}`
            : `Claimed: ${item?.issued_count || 0}`}
        </Text>
        <Text style={[styles.statText, { color: t.gold }]}>
          Redeemed: {item?.redeemed_count || 0}
        </Text>
      </View>

      <Text style={[styles.dates, { color: t.textMuted }]}>
        {formatDate(item?.valid_from)} — {formatDate(item?.valid_until)}
      </Text>

      {canManage ? (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn, { backgroundColor: t.info }]}
            onPress={() => onEdit && onEdit(item)}>
            <Ionicons name="create-outline" size={16} color={t.white} />
            <Text style={[styles.actionText, { color: t.white }]}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: isActive ? t.warning : t.success },
            ]}
            onPress={() =>
              onToggleStatus && onToggleStatus(item, isActive ? 'paused' : 'active')
            }>
            <Ionicons
              name={isActive ? 'pause-outline' : 'play-outline'}
              size={16}
              color={t.white}
            />
            <Text style={[styles.actionText, { color: t.white }]}>
              {isActive ? 'Pause' : 'Activate'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

export default CampaignCard;

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  discountBadge: {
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
  statusBadge: {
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
  meta: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 165, 116, 0.2)',
  },
  statText: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  dates: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  editBtn: { backgroundColor: colors.info },
  pauseBtn: { backgroundColor: colors.warning },
  activateBtn: { backgroundColor: colors.success },
  actionText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
