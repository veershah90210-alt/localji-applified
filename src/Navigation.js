import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { navigationRef } from './Utils/navigationRef';

import SplashScreen from './Screens/SplashScreen';
import WelcomeScreen from './Screens/WelcomeScreen';
import LoginScreen from './Screens/LoginScreen';
import RegisterScreen from './Screens/Auth/RegisterScreen';
import OnboardingInterestsScreen from './Screens/Auth/OnboardingInterestsScreen';
import MainTab from './Screens/MainTab';
import SearchScreen from './Screens/Home/SearchScreen';

import OfferDetailsScreen from './Screens/Offer/OfferDetailsScreen';
import BrandOfferDetailsScreen from './Screens/Offer/BrandOfferDetailsScreen';
import MerchantProfileScreen from './Screens/Offer/MerchantProfileScreen';

import CouponQRScreen from './Screens/Wallet/CouponQRScreen';
import SavingsScreen from './Screens/Wallet/SavingsScreen';

import EditProfileScreen from './Screens/Profile/EditProfileScreen';
import ProfileScreen from './Screens/Profile/ProfileScreen';
import ChangePasswordScreen from './Screens/Profile/ChangePasswordScreen';
import FollowingMerchantsScreen from './Screens/Profile/FollowingMerchantsScreen';
import NotificationsScreen from './Screens/Profile/NotificationsScreen';

import MerchantRegisterScreen from './Screens/Merchant/MerchantRegisterScreen';
import AddEditCampaignScreen from './Screens/Merchant/AddEditCampaignScreen';
import MerchantSettingsScreen from './Screens/Merchant/MerchantSettingsScreen';

import AdminCategoriesScreen from './Screens/Admin/AdminCategoriesScreen';
import AdminAuditLogsScreen from './Screens/Admin/AdminAuditLogsScreen';

const Stack = createNativeStackNavigator();

const Navigation = () => {
  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName="SplashScreen"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 240,
          gestureEnabled: true,
        }}>
        <Stack.Screen name="SplashScreen" component={SplashScreen} />
        <Stack.Screen name="WelcomeScreen" component={WelcomeScreen} />
        <Stack.Screen
          name="LoginScreen"
          component={LoginScreen}
          options={{ animation: 'fade', animationDuration: 220 }}
        />
        <Stack.Screen name="RegisterScreen" component={RegisterScreen} />
        <Stack.Screen
          name="OnboardingInterests"
          component={OnboardingInterestsScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="MainTab"
          component={MainTab}
          options={{ animation: 'fade', animationDuration: 220 }}
        />

        <Stack.Screen name="OfferDetailsScreen" component={OfferDetailsScreen} />
        <Stack.Screen name="BrandOfferDetailsScreen" component={BrandOfferDetailsScreen} />
        <Stack.Screen name="MerchantProfileScreen" component={MerchantProfileScreen} />
        <Stack.Screen name="SearchScreen" component={SearchScreen} />

        <Stack.Screen
          name="CouponQRScreen"
          component={CouponQRScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="SavingsScreen" component={SavingsScreen} />

        <Stack.Screen name="EditProfileScreen" component={EditProfileScreen} />
        <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
        <Stack.Screen name="ChangePasswordScreen" component={ChangePasswordScreen} />
        <Stack.Screen name="FollowingMerchantsScreen" component={FollowingMerchantsScreen} />
        <Stack.Screen name="NotificationsScreen" component={NotificationsScreen} />

        <Stack.Screen name="MerchantRegisterScreen" component={MerchantRegisterScreen} />
        <Stack.Screen name="AddEditCampaignScreen" component={AddEditCampaignScreen} />
        <Stack.Screen name="MerchantSettingsScreen" component={MerchantSettingsScreen} />

        <Stack.Screen name="AdminCategoriesScreen" component={AdminCategoriesScreen} />
        <Stack.Screen name="AdminAuditLogsScreen" component={AdminAuditLogsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default Navigation;
