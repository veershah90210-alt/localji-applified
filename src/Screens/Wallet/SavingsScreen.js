import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useCouponContext } from '../../context/coupon_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';
import { formatCurrency, formatDate } from '../../Utils/validation';

const SavingsItem = ({ item, t }) => (
  <View style={[styles.historyCard, { backgroundColor: t.surface, borderColor: t.border }]}>
    <View style={styles.historyLeft}>
      <Text style={[styles.historyTitle, { color: t.textWhite }]}>{item?.offer_title}</Text>
      <Text style={[styles.historyMerchant, { color: t.gold }]}>{item?.business_name}</Text>
      <Text style={[styles.historyDate, { color: t.textMuted }]}>
        {formatDate(item?.redeemed_at)}
      </Text>
    </View>
    <View style={styles.historyRight}>
      <Text style={[styles.savedAmt, { color: t.success }]}>
        +{formatCurrency(item?.actual_discount)}
      </Text>
      <Text style={[styles.billAmt, { color: t.textMuted }]}>
        Bill: {formatCurrency(item?.purchase_amount)}
      </Text>
    </View>
  </View>
);

const SavingsScreen = props => {
  const { FetchSavings, savings_summary, savings_loading } = useCouponContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchSavings(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchSavings(props);
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="Your Savings" subtitle="VERIFIED REDEMPTIONS" />

      {savings_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={savings_summary?.history || []}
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
          ListHeaderComponent={
            <View style={styles.summaryWrap}>
              <View style={[styles.summaryCard, { backgroundColor: t.surface, borderColor: t.gold }]}>
                <Ionicons name="cash-outline" size={32} color={t.gold} />
                <Text style={[styles.totalLabel, { color: t.gold }]}>TOTAL MONEY SAVED</Text>
                <Text style={[styles.totalValue, { color: t.textWhite }]}>
                  {formatCurrency(savings_summary?.total_saved || 0)}
                </Text>
                <Text style={[styles.subValue, { color: t.textSecondary }]}>
                  Across {savings_summary?.redeemed_count || 0} confirmed coupon redemptions
                </Text>
              </View>
              <Text style={[styles.historyHeading, { color: t.gold }]}>SAVINGS HISTORY</Text>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="trending-up-outline"
              title="No Confirmed Savings Yet"
              subtitle="Redeem an active coupon in-store to start tracking your real savings."
            />
          }
          renderItem={({ item }) => <SavingsItem item={item} t={t} />}
        />
      )}
    </LinearGradient>
  );
};

export default SavingsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 100, flexGrow: 1 },
  summaryWrap: { padding: 16 },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gold,
  },
  totalLabel: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 10,
  },
  totalValue: {
    color: colors.white,
    fontSize: 36,
    fontWeight: '900',
    marginTop: 4,
  },
  subValue: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 6,
  },
  historyHeading: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 22,
    marginBottom: 4,
  },
  historyCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyLeft: { flex: 1, paddingRight: 10 },
  historyTitle: { color: colors.white, fontSize: 15, fontWeight: '700' },
  historyMerchant: { color: colors.gold, fontSize: 12, marginTop: 2 },
  historyDate: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  historyRight: { alignItems: 'flex-end' },
  savedAmt: { color: colors.success, fontSize: 17, fontWeight: '800' },
  billAmt: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
});
