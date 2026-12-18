import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from './ScalePressable';
import FadeImage from './FadeImage';
import colors from '../Utils/colors';
import { getMerchantImageUri } from '../Utils/media';
import { fonts } from '../Utils/typography';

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
      <View style={[styles.imageWrap, { backgroundColor: t.surfaceLight }]}>
        <FadeImage
          source={{ uri: getMerchantImageUri(item) }}
          style={styles.coverImage}
          resizeMode="cover"
        />
        <View
          style={[
            styles.dealsBadge,
            { backgroundColor: 'rgba(2, 6, 12, 0.78)' },
          ]}>
          <Text style={[styles.dealsText, { color: '#FFFFFF' }]}>
            {(() => {
              const count = item?.active_campaigns_count || 0;
              return `${count} ${count === 1 ? 'OFFER' : 'OFFERS'}`;
            })()}
          </Text>
        </View>
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: t.textWhite }]} numberOfLines={1} ellipsizeMode="tail">
          {item?.business_name}
        </Text>
        <Text style={[styles.category, { color: t.textMuted }]} numberOfLines={1} ellipsizeMode="tail">
          {item?.category_name || 'Local Store'} • {item?.city}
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
    borderRadius: 16,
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
    backgroundColor: '#EAECEF',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  dealsBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dealsText: {
    fontFamily: fonts.heading,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  info: {
    padding: 12,
  },
  name: {
    fontFamily: fonts.heading,
    fontSize: 15.5,
    fontWeight: '800',
  },
  category: {
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 3,
  },
});
