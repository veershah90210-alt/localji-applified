import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path, Circle, Mask, Rect } from 'react-native-svg';
import { fonts } from '../Utils/typography';

/**
 * Vector Localji brand mark (tilted orange ticket with location pin + optional wordmark).
 * Transparent background so it renders crisply in both light and dark modes.
 */
const LocaljiLogo = ({
  size = 40,
  showWordmark = true,
  layout = 'vertical',
  color = '#FC8019',
  style,
}) => {
  const iconW = size;
  const iconH = Math.round(size * 0.68);
  const isHorizontal = layout === 'horizontal';
  const wordSize = isHorizontal
    ? Math.max(15, Math.round(size * 0.56))
    : Math.max(11, Math.round(size * 0.34));

  return (
    <View style={[styles.wrap, isHorizontal && styles.wrapHorizontal, style]}>
      <Svg width={iconW} height={iconH} viewBox="0 0 120 82">
        <G transform="translate(60 41) rotate(-12) translate(-52 -32)">
          <Mask id="ticketCutout">
            <Rect x="0" y="0" width="104" height="64" rx="14" fill="#FFFFFF" />
            <Circle cx="0" cy="32" r="10" fill="#000000" />
            <Circle cx="104" cy="32" r="10" fill="#000000" />
          </Mask>
          <Rect
            x="0"
            y="0"
            width="104"
            height="64"
            rx="14"
            fill={color}
            mask="url(#ticketCutout)"
          />
          {/* Location pin cutout */}
          <Path
            d="M52 12 C42.6 12 35 19.6 35 29 C35 41.2 52 54 52 54 C52 54 69 41.2 69 29 C69 19.6 61.4 12 52 12 Z"
            fill="#FFFFFF"
          />
          <Circle cx="52" cy="28" r="6.5" fill={color} />
        </G>
      </Svg>
      {showWordmark ? (
        <Text
          style={[
            styles.wordmark,
            isHorizontal && styles.wordmarkHorizontal,
            {
              fontSize: wordSize,
              lineHeight: Math.round(wordSize * 1.15),
              color,
            },
          ]}
          numberOfLines={1}>
          Localji
        </Text>
      ) : null}
    </View>
  );
};

export default LocaljiLogo;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrapHorizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  wordmark: {
    fontFamily: fonts.display,
    fontWeight: '900',
    letterSpacing: -0.6,
    marginTop: 2,
  },
  wordmarkHorizontal: {
    marginTop: 0,
    letterSpacing: -0.4,
  },
});
