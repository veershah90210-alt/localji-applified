import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from './ScalePressable';
import FadeImage from './FadeImage';
import colors from '../Utils/colors';
import { getMerchantImageUri } from '../Utils/media';

const MerchantCard = ({ item, onPress, compact = false }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  return (
    <ScalePressable
      style={[
        styles.card,
        { backgroundColor: t.surface, borderColor: t.border },
        compact && styles.compactCard,
      ]}
      onPress={() => onPress && onPress(item)}
      scaleTo={0.98}>
      <View style={styles.imageWrap}>
        <FadeImage
          source={{ uri: getMerchantImageUri(item) }}
          style={styles.coverImage}
          resizeMode="cover"
        />
        <View
          style={[
            styles.dealsBadge,
            { backgroundColor: 'rgba(16, 17, 20, 0.82)', borderColor: t.gold },
          ]}>
          <Text style={[styles.dealsText, { color: t.gold }]}>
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
          {item?.distance_km !== null && item?.distance_km !== undefined
            ? ` • ${item.distance_km} km`
            : ''}
        </Text>
      </View>
    </ScalePressable>
  );
};

export default React.memo(MerchantCard);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
  },
  compactCard: {
    width: 214,
    marginHorizontal: 0,
    marginRight: 12,
    marginTop: 0,
  },
  imageWrap: {
    height: 108,
    width: '100%',
    backgroundColor: '#16171D',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  dealsBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  dealsText: {
    fontSize: 10,
    fontWeight: '800',
  },
  info: {
    padding: 12,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
  },
  category: {
    fontSize: 12,
    marginTop: 3,
  },
});
