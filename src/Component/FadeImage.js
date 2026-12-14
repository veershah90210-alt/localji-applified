import React, { useRef } from 'react';
import { Animated } from 'react-native';

/**
 * Smooth native-driver opacity fade-in image wrapper.
 */
const FadeImage = ({ style, onLoad, ...rest }) => {
  const opacity = useRef(new Animated.Value(0)).current;

  const handleLoad = e => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
    if (onLoad) onLoad(e);
  };

  return (
    <Animated.Image
      {...rest}
      onLoad={handleLoad}
      style={[style, { opacity }]}
    />
  );
};

export default FadeImage;
