import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useCouponContext } from '../../context/coupon_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CouponCard from '../../Component/CouponCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const WalletScreen = props => {
  const { FetchWallet, wallet, wallet_loading } = useCouponContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [activeTab, setActiveTab] = useState('active');
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchWallet(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchWallet(props, true);
    setRefreshing(false);
  };

  const currentList = wallet?.[activeTab] || [];

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="Coupon Wallet" subtitle="YOUR DIGITAL COUPONS" />

      <View style={[styles.tabRow, { backgroundColor: t.surface, borderColor: t.border }]}>
        {[
          { key: 'active', label: `Active (${wallet?.active?.length || 0})` },
          { key: 'redeemed', label: `Redeemed (${wallet?.redeemed?.length || 0})` },
          { key: 'expired', label: `Expired (${wallet?.expired?.length || 0})` },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
            onPress={() => setActiveTab(tab.key)}>
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {wallet_loading && !refreshing && currentList.length === 0 && !(wallet?.active?.length || wallet?.redeemed?.length || wallet?.expired?.length) ? (
        <Loader />
      ) : (
        <FlatList
          data={currentList}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[t.gold]}
              tintColor={t.gold}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="wallet-outline"
              title={`No ${activeTab} coupons`}
              subtitle={
                activeTab === 'active'
                  ? 'Explore nearby deals and claim your first coupon!'
                  : `Your ${activeTab} coupons will appear here.`
              }
              actionTitle={activeTab === 'active' ? 'Explore Deals' : undefined}
              onAction={
                activeTab === 'active'
                  ? () => props.navigation.navigate('ExploreTab')
                  : undefined
              }
            />
          }
          renderItem={({ item }) => (
            <CouponCard
              item={item}
              onPress={coupon =>
                props.navigation.navigate('CouponQRScreen', {
                  couponId: coupon.id,
                  coupon,
                })
              }
            />
          )}
        />
      )}
    </LinearGradient>
  );
};

export default WalletScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.gold,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: colors.themecolor,
  },
  listContent: {
    paddingBottom: 100,
    flexGrow: 1,
  },
});
