import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLoginContext } from '../context/login_context';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';

// Customer Tabs
import HomeScreen from './Home/HomeScreen';
import ExploreScreen from './Home/ExploreScreen';
import WalletScreen from './Wallet/WalletScreen';
import SavingsScreen from './Wallet/SavingsScreen';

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

const MainTab = () => {
  const { user_info } = useLoginContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const role = user_info?.role || 'customer';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: t.themecolor,
          borderTopColor: t.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: t.gold,
        tabBarInactiveTintColor: t.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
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
          return <Ionicons name={iconName} size={size} color={color} />;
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
          <Tab.Screen
            name="SavingsTab"
            component={SavingsScreen}
            options={{ tabBarLabel: 'Savings' }}
          />
          <Tab.Screen
            name="ProfileTab"
            component={ProfileScreen}
            options={{ tabBarLabel: 'Profile' }}
          />
        </>
      )}
    </Tab.Navigator>
  );
};

export default MainTab;
