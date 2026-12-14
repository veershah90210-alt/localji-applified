import React, { useRef } from 'react';
import { Animated, TouchableWithoutFeedback } from 'react-native';
import { triggerLightImpact } from '../Utils/haptics';

/**
 * UI-thread (useNativeDriver) tactile pressable with snappy spring scale & opacity feedback.
 */
const ScalePressable = ({
  children,
  onPress,
  disabled = false,
  scaleTo = 0.97,
  haptic = false,
  style,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: scaleTo,
        speed: 45,
        bounciness: 4,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0.9,
        duration: 90,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        speed: 40,
        bounciness: 6,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePress = e => {
    if (disabled) return;
    if (haptic) triggerLightImpact();
    if (onPress) onPress(e);
  };

  return (
    <TouchableWithoutFeedback
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}>
      <Animated.View style={[style, { transform: [{ scale }], opacity }]}>
        {children}
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

export default ScalePressable;
