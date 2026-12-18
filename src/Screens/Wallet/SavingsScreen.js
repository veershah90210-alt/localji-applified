import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCouponContext } from '../../context/coupon_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import LocaljiIcon from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';
import { formatCurrency, formatDate } from '../../Utils/validation';
import { fonts } from '../../Utils/typography';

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
  const { FetchSavings, savings_summary, savings_loading, savings_loaded } = useCouponContext();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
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
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader title="Total Savings" onBack={() => props.navigation.goBack()} />

      {(!savings_loaded || savings_loading) && !refreshing && !(savings_summary?.history?.length) ? (
        <Loader />
      ) : (
        <FlatList
          data={savings_summary?.history || []}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={[styles.listContent, { paddingBottom: 32 + insets.bottom }]}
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
              <View style={[styles.summaryCard, { backgroundColor: t.surface, borderColor: t.border }]}>
                <View style={[styles.summaryIconWrap, { backgroundColor: t.surfaceMint }]}>
                  <LocaljiIcon name="total_savings" size={26} accentColor={t.success} />
                </View>
                <Text style={[styles.totalLabel, { color: t.success }]}>TOTAL CONFIRMED SAVINGS</Text>
                <Text style={[styles.totalValue, { color: t.textWhite }]}>
                  {formatCurrency(savings_summary?.total_saved || 0)}
                </Text>
                <Text style={[styles.subValue, { color: t.textMuted }]}>
                  Across {savings_summary?.redeemed_count || 0} store redemptions
                </Text>
              </View>
              <Text style={[styles.historyHeading, { color: t.textMuted }]}>REDEMPTION HISTORY</Text>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="trending-up-outline"
              title="No confirmed savings yet"
              subtitle="Redeem a coupon in-store to track your savings here."
            />
          }
          renderItem={({ item }) => <SavingsItem item={item} t={t} />}
        />
      )}
    </View>
  );
};

export default SavingsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 100, flexGrow: 1 },
  summaryWrap: { padding: 16 },
  summaryCard: {
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#02060C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  summaryIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EEFBF3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  totalLabel: {
    fontFamily: fonts.heading,
    color: '#1BA672',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 10,
  },
  totalValue: {
    fontFamily: fonts.display,
    color: '#02060C',
    fontSize: 36,
    fontWeight: '900',
    marginTop: 4,
  },
  subValue: {
    fontFamily: fonts.body,
    color: '#686B78',
    fontSize: 12.5,
    marginTop: 4,
  },
  historyHeading: {
    fontFamily: fonts.heading,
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
