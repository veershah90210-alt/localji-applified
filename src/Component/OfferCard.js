import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from './ScalePressable';
import FadeImage from './FadeImage';
import LocaljiIcon from './LocaljiIcon';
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

  // Horizontal carousel / hero card
  if (compact || hero) {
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
            <Text style={styles.discountText}>{discountLabel}</Text>
          </View>
          {item?.distance_km !== null && item?.distance_km !== undefined ? (
            <View style={styles.distanceBadge}>
              <LocaljiIcon name="location" size={11} inkColor="#FFFFFF" accentColor="#FFFFFF" />
              <Text style={styles.distanceText}>{item.distance_km} km</Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.body, hero && styles.heroBody]}>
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
          </View>
        </View>
      </ScalePressable>
    );
  }

  // Default vertical deal listing: Amazon-style image on left, info on right
  const minPurchase = Number(item?.min_purchase || 0);
  return (
    <ScalePressable
      style={[
        styles.amazonCard,
        { backgroundColor: t.surface, borderColor: t.border },
      ]}
      onPress={() => onPress && onPress(item)}
      scaleTo={0.98}>
      <View style={[styles.amazonImgWrap, { backgroundColor: t.surfaceLight }]}>
        <FadeImage
          source={{ uri: getOfferImageUri(item) }}
          style={styles.coverImage}
          resizeMode="cover"
        />
      </View>

      <View style={styles.amazonInfoCol}>
        <View style={styles.amazonBadgeRow}>
          <View style={[styles.amazonDiscountPill, { backgroundColor: t.gold }]}>
            <Text style={styles.amazonDiscountText}>{discountLabel}</Text>
          </View>
          {item?.category_name ? (
            <Text style={[styles.amazonCatText, { color: t.textMuted }]} numberOfLines={1}>
              {item.category_name}
            </Text>
          ) : null}
        </View>

        <Text
          style={[styles.amazonTitle, { color: t.textWhite }]}
          numberOfLines={2}
          ellipsizeMode="tail">
          {item?.title || 'Local Offer'}
        </Text>

        <Text
          style={[styles.amazonMerchant, { color: t.textSecondary }]}
          numberOfLines={1}
          ellipsizeMode="tail">
          {item?.business_name || 'Local Store'}
        </Text>

        <View style={styles.amazonMetaRow}>
          {item?.distance_km !== null && item?.distance_km !== undefined ? (
            <View style={styles.amazonMetaItem}>
              <LocaljiIcon name="location" size={11} inkColor={t.textMuted} accentColor={t.gold} />
              <Text style={[styles.amazonMetaText, { color: t.textMuted }]}>
                {item.distance_km} km
              </Text>
            </View>
          ) : null}
          {minPurchase > 0 ? (
            <Text style={[styles.amazonMetaText, { color: t.textMuted }]}>
              Min. {formatCurrency(minPurchase)}
            </Text>
          ) : null}
          <View style={{ flex: 1 }} />
          <Ionicons name="chevron-forward" size={15} color={t.gold} />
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

  // Amazon-style left-image, right-info layout
  amazonCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm + 2,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 12,
  },
  amazonImgWrap: {
    width: 112,
    height: 116,
    borderRadius: 10,
    overflow: 'hidden',
  },
  amazonInfoCol: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  amazonBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amazonDiscountPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  amazonDiscountText: {
    fontFamily: fonts.display,
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  amazonCatText: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  amazonTitle: {
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
    marginTop: 4,
  },
  amazonMerchant: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
  amazonMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  amazonMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  amazonMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
