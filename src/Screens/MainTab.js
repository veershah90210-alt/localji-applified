import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  Keyboard,
  Platform,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLoginContext } from '../context/login_context';
import { useBasicContext } from '../context/basic_context';
import { TabBarProvider, useTabBarVisibility } from '../context/tab_bar_context';
import { triggerSelectionHaptic } from '../Utils/haptics';
import LocaljiLogo from '../Component/LocaljiLogo';
import LocaljiIcon from '../Component/LocaljiIcon';
import colors from '../Utils/colors';
import { fonts } from '../Utils/typography';

// Customer Tabs
import HomeScreen from './Home/HomeScreen';
import ExploreScreen from './Home/ExploreScreen';
import WalletScreen from './Wallet/WalletScreen';

// Merchant Tabs
import MerchantDashboardScreen from './Merchant/MerchantDashboardScreen';
import CampaignListScreen from './Merchant/CampaignListScreen';
import QRScannerScreen from './Merchant/QRScannerScreen';
import MerchantSettingsScreen from './Merchant/MerchantSettingsScreen';

// Admin Tabs
import AdminDashboardScreen from './Admin/AdminDashboardScreen';
import AdminMerchantsScreen from './Admin/AdminMerchantsScreen';
import AdminModerationScreen from './Admin/AdminModerationScreen';
import AdminBrandOffersScreen from './Admin/AdminBrandOffersScreen';

// Shared Profile Tab
import ProfileScreen from './Profile/ProfileScreen';

const Tab = createBottomTabNavigator();

const CustomerTopHeader = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user_info } = useLoginContext();
  const {
    selected_location,
    gps_loading,
    DetectAndPinpointCity,
    notifications_array,
    FetchNotifications,
    theme,
  } = useBasicContext();
  const t = theme || colors;
  const totalSaved = Math.round(user_info?.stats?.total_saved || 0);
  const unreadCount = (notifications_array || []).filter(n => !n.is_read).length;

  useEffect(() => {
    FetchNotifications();
  }, []);

  return (
    <View
      style={[
        tabStyles.topHeader,
        {
          paddingTop: insets.top + 8,
          backgroundColor: t.surface,
          borderBottomColor: t.border,
        },
      ]}>
      <View style={tabStyles.headerRow}>
        <LocaljiLogo size={34} showWordmark color={t.gold} />
        <View style={tabStyles.greetingWrap}>
          <Text style={[tabStyles.greeting, { color: t.textWhite }]} numberOfLines={1} ellipsizeMode="tail">
            {user_info?.name?.split(' ')[0] ? `Hi, ${user_info.name.split(' ')[0]}` : 'Localji'}
          </Text>
          <TouchableOpacity
            activeOpacity={0.75}
            style={tabStyles.locationPill}
            disabled={gps_loading}
            onPress={() => DetectAndPinpointCity(true)}>
            <LocaljiIcon name="location" size={13} inkColor={t.textSecondary} accentColor={t.textSecondary} />
            <Text style={[tabStyles.locationText, { color: t.textSecondary }]} numberOfLines={1} ellipsizeMode="tail">
              {gps_loading ? 'Locating...' : selected_location?.city || 'Locating...'}
            </Text>
            <Ionicons name="chevron-down" size={12} color={t.textMuted} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            tabStyles.savedPill,
            {
              backgroundColor: t.surfaceMint,
              borderColor: t.mode === 'dark' ? '#1E3A2F' : '#C6F0D8',
            },
          ]}
          onPress={() => navigation.navigate('SavingsScreen')}>
          <LocaljiIcon name="savings" size={13} accentColor={t.success} />
          <Text style={[tabStyles.savedPillText, { color: t.success }]} numberOfLines={1}>
            ₹{totalSaved}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[tabStyles.notifBtn, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
          onPress={() => navigation.navigate('NotificationsScreen')}>
          <LocaljiIcon name="notifications" size={19} />
          {unreadCount > 0 ? (
            <View
              style={{
                position: 'absolute',
                top: -3,
                right: -3,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: t.gold,
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: 3,
              }}>
              <Text style={{ color: '#FFFFFF', fontSize: 9, fontWeight: '900' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={tabStyles.profileBtn}
          onPress={() => navigation.navigate('ProfileScreen')}>
          {user_info?.avatar_url ? (
            <Image source={{ uri: user_info.avatar_url }} style={tabStyles.profileAvatarImg} />
          ) : (
            <Text style={tabStyles.profileAvatarText}>
              {(user_info?.name || 'U').charAt(0).toUpperCase()}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const TAB_ICON_MAP = {
  HomeTab: 'home',
  ExploreTab: 'explore',
  WalletTab: 'saved',
  SavingsTab: 'savings',
  MerchantDashTab: 'savings',
  CampaignsTab: 'offers',
  ScannerTab: 'scan',
  BusinessTab: 'business',
  AdminDashTab: 'all',
  AdminMerchantsTab: 'business',
  AdminModerationTab: 'verified',
  AdminBrandsTab: 'deals',
  ProfileTab: 'profile',
};

const AnimatedTabBar = ({ state, descriptors, navigation }) => {
  const { tabBarTranslateY } = useTabBarVisibility();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [barWidth, setBarWidth] = useState(() => Dimensions.get('window').width);
  const activeIndex = state?.index || 0;
  const [visualIndex, setVisualIndex] = useState(activeIndex);
  const routes = state?.routes || [];
  const routeCount = Math.max(routes.length, 1);
  const slotWidth = barWidth / routeCount;

  const pillX = useRef(new Animated.Value(activeIndex * slotWidth)).current;
  const pillInitialized = useRef(false);
  const lastIndexRef = useRef(activeIndex);
  const lastWidthRef = useRef(slotWidth);
  const animRef = useRef(null);

  const slideToIndex = idx => {
    if (slotWidth <= 0) return;
    if (animRef.current) {
      animRef.current.stop();
    }
    const anim = Animated.timing(pillX, {
      toValue: idx * slotWidth,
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
    if (slotWidth <= 0) return;
    if (!pillInitialized.current) {
      pillInitialized.current = true;
      lastIndexRef.current = activeIndex;
      lastWidthRef.current = slotWidth;
      pillX.setValue(activeIndex * slotWidth);
      setVisualIndex(activeIndex);
      return;
    }

    if (lastIndexRef.current !== activeIndex) {
      lastIndexRef.current = activeIndex;
      lastWidthRef.current = slotWidth;
      setVisualIndex(activeIndex);
      slideToIndex(activeIndex);
    } else if (visualIndex !== activeIndex) {
      setVisualIndex(activeIndex);
    } else if (Math.abs(lastWidthRef.current - slotWidth) > 0.5) {
      lastWidthRef.current = slotWidth;
      if (animRef.current) {
        animRef.current.stop();
        animRef.current = null;
      }
      pillX.setValue(activeIndex * slotWidth);
    }
  }, [activeIndex, slotWidth]);

  useEffect(() => {
    let hideTimer = null;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      setKeyboardVisible(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        setKeyboardVisible(false);
      }, Platform.OS === 'android' ? 220 : 0);
    });
    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      if (animRef.current) animRef.current.stop();
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  return (
    <Animated.View
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - barWidth) > 1) {
          setBarWidth(w);
          const nextSlot = w / routeCount;
          pillX.setValue(activeIndex * nextSlot);
        }
      }}
      style={[
        tabStyles.animatedTabWrap,
        {
          backgroundColor: t.surface,
          paddingBottom: Math.max(insets.bottom, 8),
          transform: [{ translateY: tabBarTranslateY }],
        },
      ]}>
      {slotWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            tabStyles.slidingGuideWrap,
            {
              width: slotWidth,
              transform: [{ translateX: pillX }],
            },
          ]}>
          <View style={[tabStyles.slidingTopBar, { backgroundColor: t.gold }]} />
          <View style={[tabStyles.slidingIconPill, { backgroundColor: t.goldFaint }]} />
        </Animated.View>
      ) : null}

      <View style={tabStyles.tabItemsRow}>
        {routes.map((route, idx) => {
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title || route.name;
          const focused = visualIndex === idx;
          const iconName = TAB_ICON_MAP[route.name] || 'home';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (event.defaultPrevented) return;
            if (activeIndex === idx) return;

            lastIndexRef.current = idx;
            setVisualIndex(idx);
            slideToIndex(idx);
            triggerSelectionHaptic();
            navigation.navigate(route.name);
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              activeOpacity={0.85}
              onPress={onPress}
              onLongPress={onLongPress}
              style={tabStyles.tabItemBtn}>
              <View style={tabStyles.iconPill}>
                <LocaljiIcon name={iconName} size={20} active={focused} />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  tabStyles.tabLabelText,
                  { color: focused ? t.gold : t.textMuted },
                ]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </Animated.View>
  );
};

const MainTab = () => {
  const { user_info } = useLoginContext();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const role = user_info?.role || 'customer';

  return (
    <TabBarProvider>
      <View style={[tabStyles.root, { backgroundColor: t.background }]}>
        {role === 'customer' ? <CustomerTopHeader /> : null}
        <Tab.Navigator
          tabBar={props => <AnimatedTabBar {...props} />}
          screenListeners={{
            tabPress: () => triggerSelectionHaptic(),
          }}
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: t.surface,
            borderTopColor: 'transparent',
            borderTopWidth: 0,
            height: 62 + Math.max(insets.bottom, 8),
            paddingBottom: Math.max(insets.bottom, 8),
            paddingTop: 6,
            elevation: 0,
            shadowOpacity: 0,
            shadowRadius: 0,
          },
        tabBarItemStyle: {
          justifyContent: 'center',
          alignItems: 'center',
          paddingVertical: 2,
        },
        tabBarIconStyle: {
          width: 46,
          height: 30,
        },
        tabBarActiveTintColor: t.gold,
        tabBarInactiveTintColor: t.textMuted,
        tabBarLabelStyle: {
          fontFamily: fonts.heading,
          fontSize: 11,
          fontWeight: '800',
          marginTop: 2,
        },
        tabBarIcon: ({ focused }) => {
          let iconName = 'home';
          if (route.name === 'HomeTab') iconName = 'home';
          else if (route.name === 'ExploreTab') iconName = 'explore';
          else if (route.name === 'WalletTab') iconName = 'saved';
          else if (route.name === 'SavingsTab') iconName = 'savings';
          else if (route.name === 'MerchantDashTab') iconName = 'savings';
          else if (route.name === 'CampaignsTab') iconName = 'offers';
          else if (route.name === 'ScannerTab') iconName = 'scan';
          else if (route.name === 'BusinessTab') iconName = 'business';
          else if (route.name === 'AdminDashTab') iconName = 'all';
          else if (route.name === 'AdminMerchantsTab') iconName = 'business';
          else if (route.name === 'AdminModerationTab') iconName = 'verified';
          else if (route.name === 'AdminBrandsTab') iconName = 'deals';
          else if (route.name === 'ProfileTab') iconName = 'profile';
          return (
            <View style={tabStyles.iconPill}>
              <LocaljiIcon name={iconName} size={20} active={focused} />
            </View>
          );
        },
      })}>
      {role === 'admin' ? (
        <>
          <Tab.Screen
            name="AdminDashTab"
            component={AdminDashboardScreen}
            options={{ tabBarLabel: 'Overview' }}
          />
          <Tab.Screen
            name="AdminMerchantsTab"
            component={AdminMerchantsScreen}
            options={{ tabBarLabel: 'Merchants' }}
          />
          <Tab.Screen
            name="AdminModerationTab"
            component={AdminModerationScreen}
            options={{ tabBarLabel: 'Reports' }}
          />
          <Tab.Screen
            name="AdminBrandsTab"
            component={AdminBrandOffersScreen}
            options={{ tabBarLabel: 'Brands' }}
          />
          <Tab.Screen
            name="ProfileTab"
            component={ProfileScreen}
            options={{ tabBarLabel: 'Profile' }}
          />
        </>
      ) : role === 'merchant' ? (
        <>
          <Tab.Screen
            name="MerchantDashTab"
            component={MerchantDashboardScreen}
            options={{ tabBarLabel: 'Dashboard' }}
          />
          <Tab.Screen
            name="CampaignsTab"
            component={CampaignListScreen}
            options={{ tabBarLabel: 'Campaigns' }}
          />
          <Tab.Screen
            name="ScannerTab"
            component={QRScannerScreen}
            options={{ tabBarLabel: 'Scan QR' }}
          />
          <Tab.Screen
            name="BusinessTab"
            component={MerchantSettingsScreen}
            options={{ tabBarLabel: 'Business' }}
          />
        </>
      ) : (
        <>
          <Tab.Screen
            name="HomeTab"
            component={HomeScreen}
            options={{ tabBarLabel: 'Home' }}
          />
          <Tab.Screen
            name="ExploreTab"
            component={ExploreScreen}
            options={{ tabBarLabel: 'Explore' }}
          />
          <Tab.Screen
            name="WalletTab"
            component={WalletScreen}
            options={{ tabBarLabel: 'Saved' }}
          />
        </>
      )}
    </Tab.Navigator>
    </View>
    </TabBarProvider>
  );
};

export default MainTab;

const tabStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  topHeader: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9EB',
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  topLogo: {
    width: 38,
    height: 28,
  },
  greetingWrap: {
    flex: 1,
    flexShrink: 1,
  },
  greeting: {
    fontFamily: fonts.display,
    fontSize: 17,
    fontWeight: '900',
    color: '#02060C',
    letterSpacing: -0.3,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'transparent',
    gap: 3,
    marginTop: 1,
  },
  locationText: {
    fontFamily: fonts.medium,
    flexShrink: 1,
    color: '#3E4152',
    fontSize: 12,
    fontWeight: '700',
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEFBF3',
    borderWidth: 1,
    borderColor: '#C6F0D8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  savedPillText: {
    fontFamily: fonts.heading,
    color: '#1BA672',
    fontSize: 12,
    fontWeight: '800',
  },
  notifBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#F4F5F7',
    borderWidth: 1,
    borderColor: '#EBECEF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FC8019',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  profileAvatarImg: {
    width: 36,
    height: 36,
  },
  profileAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  animatedTabWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    elevation: 10,
  },
  slidingGuideWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 62,
    alignItems: 'center',
    zIndex: 1,
  },
  slidingTopBar: {
    width: 30,
    height: 3.5,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  slidingIconPill: {
    width: 46,
    height: 30,
    borderRadius: 15,
    marginTop: 5,
  },
  tabItemsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 62,
    zIndex: 2,
  },
  tabItemBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 8,
    height: 62,
  },
  iconPill: {
    width: 46,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabelText: {
    fontFamily: fonts.heading,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 3,
  },
});
