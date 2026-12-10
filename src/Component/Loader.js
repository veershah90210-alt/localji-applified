import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';

const LETTERS = ['L', 'O', 'C', 'A', 'L', 'J', 'I'];

const Loader = ({ label = 'LOADING' }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const animations = useRef(LETTERS.map(() => new Animated.Value(0.3))).current;

  useEffect(() => {
    const sequence = animations.map((anim, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 90),
          Animated.timing(anim, {
            toValue: 1,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.3,
            duration: 350,
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    const parallel = Animated.parallel(sequence);
    parallel.start();
    return () => parallel.stop();
  }, [animations]);

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {LETTERS.map((char, idx) => (
          <Animated.Text
            key={`${char}-${idx}`}
            style={[
              styles.letter,
              {
                color: t.gold,
                opacity: animations[idx],
                transform: [
                  {
                    scale: animations[idx].interpolate({
                      inputRange: [0.3, 1],
                      outputRange: [0.92, 1.12],
                    }),
                  },
                ],
              },
            ]}>
            {char}
          </Animated.Text>
        ))}
      </View>
      <Animated.Text style={[styles.subLabel, { color: t.textMuted }]}>{label}</Animated.Text>
    </View>
  );
};

export default Loader;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  letter: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.gold,
    letterSpacing: 3,
  },
  subLabel: {
    marginTop: 10,
    fontSize: 11,
    letterSpacing: 3,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
