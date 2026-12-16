import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';

/**
 * Lightweight GPU-animated skeleton matching HomeScreen's Savings, Spotlight, and Deals layout.
 */
const HomeSkeleton = () => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.wrap}>
      {/* Category Grid Skeleton */}
      <Animated.View
        style={[
          styles.catCard,
          { opacity: pulse, backgroundColor: t.surface, borderColor: t.border },
        ]}>
        <View style={styles.catGrid}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <View key={idx} style={styles.catCell}>
              <View style={[styles.catBox, { backgroundColor: t.surfaceLight }]} />
              <View style={[styles.catLine, { backgroundColor: t.surfaceLight }]} />
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Savings Banner Skeleton */}
      <Animated.View
        style={[
          styles.savingsBanner,
          { opacity: pulse, backgroundColor: t.surface, borderColor: t.border },
        ]}
      />

      {/* Spotlight Card Skeleton */}
      <Animated.View
        style={[
          styles.spotlightCard,
          { opacity: pulse, backgroundColor: t.surface, borderColor: t.border },
        ]}>
        <View style={[styles.spotlightImg, { backgroundColor: t.surfaceLight }]} />
        <View style={styles.spotlightBody}>
          <View style={[styles.lineLg, { backgroundColor: t.surfaceLight }]} />
          <View style={[styles.lineSm, { backgroundColor: t.surfaceLight }]} />
        </View>
      </Animated.View>

      {/* Horizontal Row Skeleton */}
      <Animated.View style={[styles.rowWrap, { opacity: pulse }]}>
        <View style={[styles.smallCard, { backgroundColor: t.surface, borderColor: t.border }]} />
        <View style={[styles.smallCard, { backgroundColor: t.surface, borderColor: t.border }]} />
      </Animated.View>
    </View>
  );
};

export default HomeSkeleton;

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    paddingTop: 14,
  },
  catCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  catCell: {
    width: '24%',
    alignItems: 'center',
  },
  catBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFF0E5',
  },
  catLine: {
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFF0E5',
    marginTop: 6,
  },
  savingsBanner: {
    height: 66,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  spotlightCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F3E5D8',
    overflow: 'hidden',
  },
  spotlightImg: {
    height: 158,
    backgroundColor: '#FFF0E5',
  },
  spotlightBody: {
    padding: 14,
    gap: 8,
  },
  lineLg: {
    width: '65%',
    height: 16,
    borderRadius: 6,
    backgroundColor: '#FFF0E5',
  },
  lineSm: {
    width: '45%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFF0E5',
  },
  rowWrap: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
  },
  smallCard: {
    width: 220,
    height: 150,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
});
