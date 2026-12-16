import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';

/**
 * Theme-aware GPU-animated skeleton placeholder for ExploreScreen and WalletScreen.
 */
const ListSkeleton = ({ variant = 'deals' }) => {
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

  if (variant === 'list' || variant === 'stores') {
    return (
      <View style={styles.listWrap}>
        {Array.from({ length: 5 }).map((_, idx) => (
          <Animated.View
            key={idx}
            style={[
              styles.rowCard,
              {
                opacity: pulse,
                backgroundColor: t.surface,
                borderColor: t.border,
              },
            ]}>
            <View style={[styles.rowThumb, { backgroundColor: t.surfaceLight }]} />
            <View style={styles.rowBody}>
              <View style={[styles.lineLg, { backgroundColor: t.surfaceLight }]} />
              <View style={[styles.lineMd, { backgroundColor: t.surfaceLight }]} />
              <View style={[styles.lineSm, { backgroundColor: t.surfaceLight }]} />
            </View>
          </Animated.View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.feedWrap}>
      {Array.from({ length: 3 }).map((_, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.feedCard,
            { opacity: pulse, backgroundColor: t.surface, borderColor: t.border },
          ]}>
          <View style={[styles.feedImg, { backgroundColor: t.surfaceLight }]} />
          <View style={styles.feedBody}>
            <View style={[styles.lineLg, { backgroundColor: t.surfaceLight }]} />
            <View style={[styles.lineMd, { backgroundColor: t.surfaceLight }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

export default ListSkeleton;

const styles = StyleSheet.create({
  listWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 12,
  },
  rowCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 12,
    alignItems: 'center',
  },
  rowThumb: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },
  rowBody: {
    flex: 1,
    gap: 8,
  },
  feedWrap: {
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 14,
  },
  feedCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  feedImg: {
    width: '100%',
    height: 170,
  },
  feedBody: {
    padding: 14,
    gap: 9,
  },
  lineLg: {
    height: 15,
    borderRadius: 7,
    width: '82%',
  },
  lineMd: {
    height: 12,
    borderRadius: 6,
    width: '58%',
  },
  lineSm: {
    height: 11,
    borderRadius: 6,
    width: '40%',
  },
});
