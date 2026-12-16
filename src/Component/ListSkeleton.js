import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';

/**
 * Theme-aware GPU-animated skeleton placeholder for ExploreScreen (2-col grid)
 * and WalletScreen (coupon ticket list).
 */
const ListSkeleton = ({ variant = 'grid' }) => {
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

  if (variant === 'list') {
    return (
      <View style={styles.listWrap}>
        {Array.from({ length: 4 }).map((_, idx) => (
          <Animated.View
            key={idx}
            style={[
              styles.ticketCard,
              {
                opacity: pulse,
                backgroundColor: t.surface,
                borderColor: t.border,
              },
            ]}>
            <View style={[styles.ticketLeft, { backgroundColor: t.surfaceLight }]} />
            <View style={styles.ticketBody}>
              <View style={[styles.lineMd, { backgroundColor: t.surfaceLight }]} />
              <View style={[styles.lineLg, { backgroundColor: t.surfaceLight }]} />
              <View style={[styles.lineSm, { backgroundColor: t.surfaceLight }]} />
            </View>
          </Animated.View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.gridWrap}>
      {/* Spotlight Card Skeleton */}
      <Animated.View
        style={[
          styles.spotlightCard,
          { opacity: pulse, backgroundColor: t.surface, borderColor: t.border },
        ]}>
        <View style={[styles.spotlightThumb, { backgroundColor: t.surfaceLight }]} />
        <View style={styles.spotlightInfo}>
          <View style={[styles.pillSm, { backgroundColor: t.surfaceLight }]} />
          <View style={[styles.lineLg, { backgroundColor: t.surfaceLight }]} />
          <View style={[styles.lineSm, { backgroundColor: t.surfaceLight }]} />
        </View>
      </Animated.View>

      {/* 2x2 Grid Skeleton */}
      <View style={styles.gridRow}>
        {Array.from({ length: 4 }).map((_, idx) => (
          <Animated.View
            key={idx}
            style={[
              styles.gridCard,
              { opacity: pulse, backgroundColor: t.surface, borderColor: t.border },
            ]}>
            <View style={[styles.gridImg, { backgroundColor: t.surfaceLight }]} />
            <View style={styles.gridBody}>
              <View style={[styles.lineLg, { backgroundColor: t.surfaceLight }]} />
              <View style={[styles.lineSm, { backgroundColor: t.surfaceLight }]} />
            </View>
          </Animated.View>
        ))}
      </View>
    </View>
  );
};

export default ListSkeleton;

const styles = StyleSheet.create({
  listWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 12,
  },
  ticketCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    alignItems: 'center',
  },
  ticketLeft: {
    width: 64,
    height: 64,
    borderRadius: 14,
  },
  ticketBody: {
    flex: 1,
    gap: 8,
  },
  gridWrap: {
    paddingHorizontal: 14,
    paddingTop: 6,
    gap: 14,
  },
  spotlightCard: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    alignItems: 'center',
  },
  spotlightThumb: {
    width: 72,
    height: 72,
    borderRadius: 14,
  },
  spotlightInfo: {
    flex: 1,
    gap: 8,
  },
  pillSm: {
    width: 74,
    height: 18,
    borderRadius: 8,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  gridCard: {
    width: '48.2%',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  gridImg: {
    width: '100%',
    height: 112,
  },
  gridBody: {
    padding: 12,
    gap: 8,
  },
  lineLg: {
    height: 14,
    borderRadius: 7,
    width: '88%',
  },
  lineMd: {
    height: 12,
    borderRadius: 6,
    width: '55%',
  },
  lineSm: {
    height: 11,
    borderRadius: 6,
    width: '62%',
  },
});
