import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  StyleSheet,
} from 'react-native';
import { useBasicContext } from '../context/basic_context';
import { triggerSelectionHaptic } from '../Utils/haptics';
import colors from '../Utils/colors';
import { fonts } from '../Utils/typography';

/**
 * High-craft segmented tab bar with a GPU-accelerated spring sliding pill guide.
 */
const SlidingSegmentedTabs = ({ tabs = [], activeKey, onChange, style }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [containerWidth, setContainerWidth] = useState(0);
  const [visualKey, setVisualKey] = useState(activeKey);
  const translateX = useRef(new Animated.Value(0)).current;
  const hasMounted = useRef(false);
  const lastIndexRef = useRef(0);
  const lastWidthRef = useRef(0);
  const animRef = useRef(null);

  const count = Math.max(tabs.length, 1);
  const activeIndex = Math.max(
    0,
    tabs.findIndex(tab => tab.key === activeKey),
  );
  const innerWidth = Math.max(0, containerWidth - 8);
  const tabWidth = innerWidth / count;

  const animateToIndex = idx => {
    if (tabWidth <= 0) return;
    if (animRef.current) {
      animRef.current.stop();
    }
    const anim = Animated.timing(translateX, {
      toValue: idx * tabWidth,
      duration: 135,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    });
    animRef.current = anim;
    anim.start(({ finished }) => {
      if (finished && animRef.current === anim) {
        animRef.current = null;
      }
    });
  };

  useEffect(() => {
    if (tabWidth <= 0) return;
    const target = activeIndex * tabWidth;
    if (!hasMounted.current) {
      hasMounted.current = true;
      lastIndexRef.current = activeIndex;
      lastWidthRef.current = tabWidth;
      translateX.setValue(target);
      setVisualKey(tabs[activeIndex]?.key ?? activeKey);
      return;
    }

    if (lastIndexRef.current !== activeIndex) {
      lastIndexRef.current = activeIndex;
      lastWidthRef.current = tabWidth;
      setVisualKey(tabs[activeIndex]?.key ?? activeKey);
      animateToIndex(activeIndex);
    } else if (Math.abs(lastWidthRef.current - tabWidth) > 0.5) {
      lastWidthRef.current = tabWidth;
      if (animRef.current) {
        animRef.current.stop();
        animRef.current = null;
      }
      translateX.setValue(target);
    }
  }, [activeIndex, tabWidth]);

  useEffect(() => {
    return () => {
      if (animRef.current) animRef.current.stop();
    };
  }, []);

  return (
    <View
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - containerWidth) > 1) {
          setContainerWidth(w);
        }
      }}
      style={[
        styles.tabRow,
        { backgroundColor: t.surface, borderColor: t.border },
        style,
      ]}>
      {tabWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.slidingPill,
            {
              width: tabWidth,
              backgroundColor: t.gold,
              transform: [{ translateX }],
            },
          ]}
        />
      ) : null}

      {tabs.map(tab => {
        const active = tab.key === visualKey;
        return (
          <TouchableOpacity
            key={tab.key}
            activeOpacity={0.85}
            style={styles.tabBtn}
            onPress={() => {
              if (tab.key !== activeKey) {
                triggerSelectionHaptic();
                onChange && onChange(tab.key);
              }
            }}>
            <Text
              numberOfLines={1}
              style={[
                styles.tabText,
                { color: t.textMuted },
                active && styles.tabTextActive,
              ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default SlidingSegmentedTabs;

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 10,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    position: 'relative',
  },
  slidingPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 10,
    shadowColor: '#FC8019',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 2,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabText: {
    fontFamily: fonts.heading,
    fontSize: 12,
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
});
