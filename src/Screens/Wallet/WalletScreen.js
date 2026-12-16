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
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import { useCouponContext } from '../../context/coupon_context';
import { useBasicContext } from '../../context/basic_context';
import { useLoginContext } from '../../context/login_context';
import { useTabBarVisibility } from '../../context/tab_bar_context';
import CustomHeader from '../../Component/CustomHeader';
import CouponCard from '../../Component/CouponCard';
import ListSkeleton from '../../Component/ListSkeleton';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';
import { fonts } from '../../Utils/typography';

const WalletScreen = props => {
  const { FetchWallet, wallet, wallet_loading } = useCouponContext();
  const { theme } = useBasicContext();
  const { token } = useLoginContext();
  const { onScrollOffset, onScrollEnd } = useTabBarVisibility();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const [activeTab, setActiveTab] = useState('active');
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      FetchWallet(props);
    }, [token]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchWallet(props, true);
    setRefreshing(false);
  };

  const currentList = wallet?.[activeTab] || [];

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />

      <View style={[styles.tabRow, { backgroundColor: t.surface, borderColor: t.border }]}>
        {[
          { key: 'active', label: `Active (${wallet?.active?.length || 0})` },
          { key: 'redeemed', label: `Redeemed (${wallet?.redeemed?.length || 0})` },
          { key: 'expired', label: `Expired (${wallet?.expired?.length || 0})` },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
            onPress={() => {
              triggerSelectionHaptic();
              setActiveTab(tab.key);
            }}>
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
        <ListSkeleton variant="list" />
      ) : (
        <FlatList
          data={currentList}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={[styles.listContent, { paddingBottom: 110 + insets.bottom }]}
          scrollEventThrottle={16}
          onScroll={e => onScrollOffset(e.nativeEvent.contentOffset.y)}
          onScrollEndDrag={onScrollEnd}
          onMomentumScrollEnd={onScrollEnd}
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
              title={
                activeTab === 'active'
                  ? 'No saved coupons yet'
                  : `No ${activeTab} coupons`
              }
              subtitle={
                activeTab === 'active'
                  ? 'Add your first deal to keep it handy at checkout.'
                  : `Your ${activeTab} coupons will appear here.`
              }
              actionTitle={activeTab === 'active' ? 'Browse Offers' : undefined}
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
    </View>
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
    fontFamily: fonts.heading,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingBottom: 100,
    flexGrow: 1,
  },
});
