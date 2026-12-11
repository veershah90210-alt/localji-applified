import React from 'react';
import { View, StyleSheet } from 'react-native';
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
          position: 'absolute',
          left: 14,
          right: 14,
          bottom: 12,
          backgroundColor: 'rgba(255, 255, 255, 0.96)',
          borderColor: 'rgba(255, 130, 40, 0.22)',
          borderWidth: 1,
          borderTopWidth: 1,
          borderRadius: 26,
          height: 70,
          paddingBottom: 8,
          paddingTop: 6,
          shadowColor: '#FF6B00',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.14,
          shadowRadius: 16,
          elevation: 8,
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
          fontSize: 11,
          fontWeight: '700',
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

const tabStyles = StyleSheet.create({
  iconPill: {
    width: 42,
    height: 28,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
