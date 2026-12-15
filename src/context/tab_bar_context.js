import React, { createContext, useCallback, useContext, useRef } from 'react';
import { Animated } from 'react-native';

const TabBarContext = createContext({
  tabBarTranslateY: new Animated.Value(0),
  onScrollOffset: () => {},
  onScrollEnd: () => {},
  showTabBar: () => {},
});

export const TabBarProvider = ({ children }) => {
  const tabBarTranslateY = useRef(new Animated.Value(0)).current;
  const isHiddenRef = useRef(false);
  const lastYRef = useRef(0);
  const idleTimerRef = useRef(null);

  const showTabBar = useCallback(() => {
    if (!isHiddenRef.current) return;
    isHiddenRef.current = false;
    Animated.spring(tabBarTranslateY, {
      toValue: 0,
      tension: 68,
      friction: 11,
      useNativeDriver: true,
    }).start();
  }, [tabBarTranslateY]);

  const hideTabBar = useCallback(() => {
    if (isHiddenRef.current) return;
    isHiddenRef.current = true;
    Animated.spring(tabBarTranslateY, {
      toValue: 110,
      tension: 75,
      friction: 12,
      useNativeDriver: true,
    }).start();
  }, [tabBarTranslateY]);

  const onScrollOffset = useCallback(
    y => {
      const dy = y - lastYRef.current;
      if (y > 28 && dy > 4) {
        hideTabBar();
      } else if (dy < -6 || y <= 12) {
        showTabBar();
      }
      lastYRef.current = y;
    },
    [hideTabBar, showTabBar],
  );

  const onScrollEnd = useCallback(() => {}, []);

  return (
    <TabBarContext.Provider
      value={{ tabBarTranslateY, onScrollOffset, onScrollEnd, showTabBar }}>
      {children}
    </TabBarContext.Provider>
  );
};

export const useTabBarVisibility = () => useContext(TabBarContext);
