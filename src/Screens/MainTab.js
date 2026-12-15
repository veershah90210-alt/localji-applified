import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, Animated, Keyboard, Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLoginContext } from '../context/login_context';
import { useBasicContext } from '../context/basic_context';
import { TabBarProvider, useTabBarVisibility } from '../context/tab_bar_context';
import { triggerSelectionHaptic } from '../Utils/haptics';
import LocaljiLogo from '../Component/LocaljiLogo';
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
  const { selected_location, gps_loading, DetectAndPinpointCity, theme } = useBasicContext();
  const t = theme || colors;
  const totalSaved = Math.round(user_info?.stats?.total_saved || 0);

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
            <Ionicons name="location" size={13} color={t.gold} />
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
          <Ionicons name="wallet-outline" size={13} color={t.success} />
          <Text style={[tabStyles.savedPillText, { color: t.success }]} numberOfLines={1}>
            ₹{totalSaved}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[tabStyles.notifBtn, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
          onPress={() => navigation.navigate('NotificationsScreen')}>
          <Ionicons name="notifications-outline" size={19} color={t.textWhite} />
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

const AnimatedTabBar = props => {
  const { tabBarTranslateY } = useTabBarVisibility();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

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
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  return (
    <Animated.View
      style={[
        tabStyles.animatedTabWrap,
        { transform: [{ translateY: tabBarTranslateY }] },
      ]}>
      <BottomTabBar {...props} />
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
            borderTopColor: t.border,
            borderTopWidth: 1,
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
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'home-outline';
          if (route.name === 'HomeTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'ExploreTab')
            iconName = focused ? 'compass' : 'compass-outline';
          else if (route.name === 'WalletTab')
            iconName = focused ? 'wallet' : 'wallet-outline';
          else if (route.name === 'SavingsTab')
            iconName = focused ? 'cash' : 'cash-outline';
          else if (route.name === 'MerchantDashTab')
            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          else if (route.name === 'CampaignsTab')
            iconName = focused ? 'pricetags' : 'pricetags-outline';
          else if (route.name === 'ScannerTab')
            iconName = focused ? 'qr-code' : 'qr-code-outline';
          else if (route.name === 'AdminDashTab')
            iconName = focused ? 'grid' : 'grid-outline';
          else if (route.name === 'AdminMerchantsTab')
            iconName = focused ? 'storefront' : 'storefront-outline';
          else if (route.name === 'AdminModerationTab')
            iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
          else if (route.name === 'AdminBrandsTab')
            iconName = focused ? 'globe' : 'globe-outline';
          else if (route.name === 'ProfileTab')
            iconName = focused ? 'person' : 'person-outline';
          return (
            <View
              style={[
                tabStyles.iconPill,
                focused && { backgroundColor: 'rgba(255, 98, 0, 0.12)' },
              ]}>
              <Ionicons name={iconName} size={20} color={color} />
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
            name="ProfileTab"
            component={ProfileScreen}
            options={{ tabBarLabel: 'Profile' }}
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
            options={{ tabBarLabel: 'Wallet' }}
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
  },
  iconPill: {
    width: 42,
    height: 28,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
