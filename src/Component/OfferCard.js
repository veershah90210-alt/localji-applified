import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { formatCurrency } from '../Utils/validation';
import { getOfferImageUri } from '../Utils/media';

const OfferCard = ({ item, onPress, compact = false }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const discountLabel =
    item?.discount_type === 'percentage'
      ? `${item.discount_value}% OFF`
      : item?.discount_value
      ? `${formatCurrency(item.discount_value)} OFF`
      : 'DEAL';

  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: t.surface, borderColor: t.border },
        compact && styles.compactCard,
      ]}
      onPress={() => onPress && onPress(item)}
      activeOpacity={0.85}>
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: getOfferImageUri(item) }}
          style={styles.coverImage}
          resizeMode="cover"
        />
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>{discountLabel}</Text>
        </View>
        {item?.distance_km !== null && item?.distance_km !== undefined ? (
          <View style={styles.distanceBadge}>
            <Ionicons name="location" size={11} color={colors.white} />
            <Text style={styles.distanceText}>{item.distance_km} km</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, { color: t.textWhite }]} numberOfLines={1}>
          {item?.title || 'Local Offer'}
        </Text>
        <View style={styles.footerRow}>
          <Text style={[styles.merchantName, { color: t.gold }]} numberOfLines={1}>
            {item?.business_name || 'Local Merchant'}
          </Text>
          {item?.remaining_coupons !== undefined ? (
            <Text style={styles.remainingText}>{item.remaining_coupons} left</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default OfferCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactCard: {
    width: 245,
    marginHorizontal: 0,
    marginRight: 12,
    marginTop: 0,
  },
  imageWrap: {
    height: 125,
    width: '100%',
    backgroundColor: colors.themecolor,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: colors.gold,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  discountText: {
    color: colors.themecolor,
    fontWeight: '900',
    fontSize: 12,
  },
  distanceBadge: {
    position: 'absolute',
    bottom: 8,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(26, 26, 26, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  distanceText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    padding: 12,
  },
  title: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 4,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  merchantName: {
    flex: 1,
    color: colors.gold,
    fontSize: 12,
    fontWeight: '600',
    marginRight: 8,
  },
  remainingText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '800',
  },
});
