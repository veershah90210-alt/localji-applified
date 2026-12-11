import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

const KeyboardAwareContext = createContext(null);

export const useKeyboardAware = () => useContext(KeyboardAwareContext);

/**
 * Dynamic keyboard-aware wrapper for forms and modals on both Android & iOS.
 * Tracks keyboard height, adds dynamic bottom padding, and automatically scrolls
 * the focused input above the keyboard once layout updates.
 */
const KeyboardAwareContainer = ({
  children,
  style,
  contentContainerStyle,
  keyboardVerticalOffset = 0,
  inModal = false,
  scrollEnabled = true,
  onScroll,
  onContentSizeChange,
  ...scrollProps
}) => {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef(null);
  const scrollYRef = useRef(0);
  const lastFocusedRef = useRef(null);
  const keyboardTopRef = useRef(0);
  const keyboardHeightRef = useRef(0);
  const pendingScrollRef = useRef(false);

  const scrollToNode = (node, kbTopOverride) => {
    if (!node || !scrollRef.current || typeof node.measureInWindow !== 'function') {
      return;
    }
    const kbHeight = keyboardHeightRef.current;
    const kbTop =
      kbTopOverride ||
      keyboardTopRef.current ||
      (kbHeight > 0 ? Dimensions.get('window').height - kbHeight : 0);

    if (!kbTop) return;

    node.measureInWindow((_x, y, _w, height) => {
      if (typeof y !== 'number' || typeof height !== 'number') return;
      const inputBottom = y + height;
      const safeLimit = kbTop - 24;
      if (inputBottom > safeLimit) {
        const delta = inputBottom - safeLimit + 24;
        scrollRef.current?.scrollTo({
          y: Math.max(0, scrollYRef.current + delta),
          animated: true,
        });
      }
    });
  };

  const registerFocusedInput = node => {
    lastFocusedRef.current = node;
    if (keyboardHeightRef.current > 0) {
      setTimeout(() => scrollToNode(node), 80);
    } else {
      pendingScrollRef.current = true;
    }
  };

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, e => {
      const h = e?.endCoordinates?.height || 0;
      const rawScreenY = e?.endCoordinates?.screenY;
      const screenY =
        rawScreenY && rawScreenY > 0
          ? rawScreenY
          : Dimensions.get('window').height - h;

      keyboardHeightRef.current = h;
      keyboardTopRef.current = screenY;
      pendingScrollRef.current = true;
      setKeyboardHeight(h);

      if (lastFocusedRef.current) {
        setTimeout(() => {
          if (pendingScrollRef.current && lastFocusedRef.current) {
            pendingScrollRef.current = false;
            scrollToNode(lastFocusedRef.current, screenY);
          }
        }, 160);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      keyboardTopRef.current = 0;
      pendingScrollRef.current = false;
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleContentSizeChange = (w, h) => {
    if (onContentSizeChange) {
      onContentSizeChange(w, h);
    }
    if (pendingScrollRef.current && keyboardHeightRef.current > 0 && lastFocusedRef.current) {
      pendingScrollRef.current = false;
      requestAnimationFrame(() => {
        scrollToNode(lastFocusedRef.current, keyboardTopRef.current);
      });
    }
  };

  const handleScroll = e => {
    scrollYRef.current = e?.nativeEvent?.contentOffset?.y || 0;
    if (onScroll) {
      onScroll(e);
    }
  };

  const androidBottomPad =
    Platform.OS === 'android' && keyboardHeight > 0
      ? { paddingBottom: keyboardHeight + (inModal ? 32 : 40) }
      : null;

  const content = (
    <KeyboardAwareContext.Provider value={{ registerFocusedInput }}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        automaticallyAdjustKeyboardInsets
        bounces
        overScrollMode="always"
        decelerationRate="normal"
        scrollEnabled={scrollEnabled}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onContentSizeChange={handleContentSizeChange}
        contentContainerStyle={[contentContainerStyle, androidBottomPad]}
        {...scrollProps}>
        {children}
      </ScrollView>
    </KeyboardAwareContext.Provider>
  );

  if (Platform.OS === 'ios') {
    return (
      <KeyboardAvoidingView
        style={[styles.flex, style]}
        behavior="padding"
        keyboardVerticalOffset={keyboardVerticalOffset}>
        {content}
      </KeyboardAvoidingView>
    );
  }

  return <View style={[styles.flex, style]}>{content}</View>;
};

export default KeyboardAwareContainer;

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
