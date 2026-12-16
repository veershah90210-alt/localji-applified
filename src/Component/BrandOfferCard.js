import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { getBrandImageUri } from '../Utils/media';

const BrandOfferCard = ({ item, onPress, compact = false }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: t.surface, borderColor: t.border },
        compact && styles.compactCard,
      ]}
      onPress={() => onPress && onPress(item)}
      activeOpacity={0.85}>
      <View style={[styles.imageWrap, { backgroundColor: t.surfaceLight }]}>
        <Image
          source={{ uri: getBrandImageUri(item) }}
          style={styles.coverImage}
          resizeMode="cover"
        />
        <View style={[styles.brandBadge, { backgroundColor: t.gold }]}>
          <Text style={styles.brandText}>{item?.brand_name || 'BRAND'}</Text>
        </View>
        <View style={styles.extBadge}>
          <Ionicons name="open-outline" size={11} color={colors.white} />
          <Text style={styles.extText}>External</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, { color: t.textWhite }]} numberOfLines={1}>
          {item?.title}
        </Text>
        {item?.coupon_code ? (
          <View style={[styles.codeBox, { backgroundColor: t.goldFaint, borderColor: t.gold }]}>
            <Text style={[styles.codeValue, { color: t.gold }]}>{item.coupon_code}</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

export default BrandOfferCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.45)',
  },
  compactCard: {
    width: 245,
    marginHorizontal: 0,
    marginRight: 12,
    marginTop: 0,
  },
  imageWrap: {
    height: 110,
    width: '100%',
    backgroundColor: colors.themecolor,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  brandBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: colors.info,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  brandText: {
    color: colors.white,
    fontWeight: '800',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  extBadge: {
    position: 'absolute',
    bottom: 8,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(26, 26, 26, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  extText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  body: {
    padding: 12,
  },
  title: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  codeBox: {
    alignSelf: 'flex-start',
    backgroundColor: colors.themecolor,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  codeValue: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '800',
  },
});
