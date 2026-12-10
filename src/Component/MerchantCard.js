import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { getMerchantImageUri } from '../Utils/media';

const MerchantCard = ({ item, onPress, compact = false }) => {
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
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: getMerchantImageUri(item) }}
          style={styles.coverImage}
          resizeMode="cover"
        />
        <View style={styles.dealsBadge}>
          <Text style={styles.dealsText}>
            {item?.active_campaigns_count || 0} deals
          </Text>
        </View>
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: t.textWhite }]} numberOfLines={1}>
          {item?.business_name}
        </Text>
        <Text style={[styles.category, { color: t.textMuted }]} numberOfLines={1}>
          {item?.category_name || 'Local Business'} • {item?.city}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default MerchantCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactCard: {
    width: 210,
    marginHorizontal: 0,
    marginRight: 12,
    marginTop: 0,
  },
  imageWrap: {
    height: 95,
    width: '100%',
    backgroundColor: colors.themecolor,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  dealsBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(26, 26, 26, 0.85)',
    borderWidth: 1,
    borderColor: colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  dealsText: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: '800',
  },
  info: {
    padding: 10,
  },
  name: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  category: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
});
