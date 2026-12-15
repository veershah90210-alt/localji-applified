import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from './ScalePressable';
import FadeImage from './FadeImage';
import colors from '../Utils/colors';
import { getOfferImageUri } from '../Utils/media';
import { typography, spacing, fonts } from '../Utils/typography';
import { formatCurrency } from '../Utils/validation';

const OfferCard = ({ item, onPress, compact = false, hero = false }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;

  const discountLabel =
    item?.discount_type === 'percentage'
      ? `${item.discount_value}% OFF`
      : item?.discount_value
      ? `${formatCurrency(item.discount_value)} OFF`
      : 'DEAL';

  return (
    <ScalePressable
      style={[
        styles.card,
        { backgroundColor: t.surface, borderColor: t.border },
        compact && styles.compactCard,
        hero && styles.heroCard,
      ]}
      onPress={() => onPress && onPress(item)}
      scaleTo={0.98}>
      <View style={[styles.imageWrap, hero && styles.heroImageWrap]}>
        <FadeImage
          source={{ uri: getOfferImageUri(item) }}
          style={styles.coverImage}
          resizeMode="cover"
        />
        <View style={[styles.discountBadge, { backgroundColor: t.gold }]}>
          <Text style={styles.discountText}>
            {discountLabel}
          </Text>
        </View>
        {item?.distance_km !== null && item?.distance_km !== undefined ? (
          <View style={styles.distanceBadge}>
            <Ionicons name="location" size={11} color="#FFFFFF" />
            <Text style={styles.distanceText}>{item.distance_km} km</Text>
          </View>
        ) : null}
      </View>

      <View style={[styles.body, hero && styles.heroBody]}>
        {hero ? (
          <Text style={[styles.eyebrow, { color: t.gold }]}>FEATURED OFFER</Text>
        ) : null}
        <Text
          style={[hero ? styles.heroTitle : styles.title, { color: t.textWhite }]}
          numberOfLines={hero ? 2 : 1}
          ellipsizeMode="tail">
          {item?.title || 'Local Offer'}
        </Text>
        <View style={styles.footerRow}>
          <Text
            style={[styles.merchantName, { color: t.textMuted }]}
            numberOfLines={1}
            ellipsizeMode="tail">
            {item?.business_name || 'Local Store'}
          </Text>
          {item?.remaining_coupons !== undefined ? (
            <Text style={[styles.remainingText, { color: t.success }]}>
              {item.remaining_coupons} left
            </Text>
          ) : null}
        </View>
      </View>
    </ScalePressable>
  );
};

export default React.memo(OfferCard);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm + 4,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#02060C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  compactCard: {
    width: 248,
    marginHorizontal: 0,
    marginRight: spacing.sm + 4,
    marginTop: 0,
  },
  heroCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  imageWrap: {
    height: 128,
    width: '100%',
    backgroundColor: '#EAECEF',
  },
  heroImageWrap: {
    height: 176,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: spacing.sm + 4,
    left: spacing.sm + 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  discountText: {
    fontFamily: fonts.display,
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 10.5,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  distanceBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(20, 20, 20, 0.82)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  distanceText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    padding: spacing.sm + 4,
  },
  heroBody: {
    padding: spacing.md,
  },
  eyebrow: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.cardTitle,
    marginBottom: spacing.xs,
  },
  heroTitle: {
    ...typography.title,
    fontSize: 20,
    lineHeight: 25,
    marginBottom: spacing.xs + 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  merchantName: {
    ...typography.caption,
    flex: 1,
    flexShrink: 1,
    marginRight: spacing.sm,
  },
  remainingText: {
    ...typography.caption,
    fontWeight: '700',
  },
});
