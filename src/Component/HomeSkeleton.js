import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

/**
 * Lightweight GPU-animated skeleton matching HomeScreen's Savings, Spotlight, and Deals layout.
 */
const HomeSkeleton = () => {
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
      <Animated.View style={[styles.catCard, { opacity: pulse }]}>
        <View style={styles.catGrid}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <View key={idx} style={styles.catCell}>
              <View style={styles.catBox} />
              <View style={styles.catLine} />
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Savings Banner Skeleton */}
      <Animated.View style={[styles.savingsBanner, { opacity: pulse }]} />

      {/* Spotlight Card Skeleton */}
      <Animated.View style={[styles.spotlightCard, { opacity: pulse }]}>
        <View style={styles.spotlightImg} />
        <View style={styles.spotlightBody}>
          <View style={styles.lineLg} />
          <View style={styles.lineSm} />
        </View>
      </Animated.View>

      {/* Horizontal Row Skeleton */}
      <Animated.View style={[styles.rowWrap, { opacity: pulse }]}>
        <View style={styles.smallCard} />
        <View style={styles.smallCard} />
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
    borderColor: '#EAECEF',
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
    backgroundColor: '#F3F4F6',
  },
  catLine: {
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
    marginTop: 6,
  },
  savingsBanner: {
    height: 66,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EAECEF',
  },
  spotlightCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EAECEF',
    overflow: 'hidden',
  },
  spotlightImg: {
    height: 158,
    backgroundColor: '#F3F4F6',
  },
  spotlightBody: {
    padding: 14,
    gap: 8,
  },
  lineLg: {
    width: '65%',
    height: 16,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  lineSm: {
    width: '45%',
    height: 12,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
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
    borderColor: '#EAECEF',
  },
});
