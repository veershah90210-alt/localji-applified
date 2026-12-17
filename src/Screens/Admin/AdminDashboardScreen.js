import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useAdminContext } from '../../context/admin_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import Loader from '../../Component/Loader';
import LocaljiIcon from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';
import { formatCurrency } from '../../Utils/validation';
import { fonts } from '../../Utils/typography';

const METRIC_ICON_MAP = {
  'people-outline': 'customer',
  'storefront-outline': 'business',
  'time-outline': 'warning',
  'pricetag-outline': 'offers',
  'ticket-outline': 'coupons',
  'checkmark-done-outline': 'redemptions',
};

const MetricCard = ({ label, value, icon, t, accent = '#FF5A00', bg = '#FFF1E6', onPress }) => {
  const mapped = METRIC_ICON_MAP[icon];
  const resolvedBg = t?.mode === 'dark' ? `${accent}24` : bg;
  const Wrap = onPress ? TouchableOpacity : View;
  return (
    <Wrap
      activeOpacity={0.8}
      onPress={onPress}
      style={[styles.metricBox, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={{ width: 38, height: 38, borderRadius: 11, backgroundColor: resolvedBg, justifyContent: 'center', alignItems: 'center' }}>
        {mapped ? (
          <LocaljiIcon name={mapped} size={20} accentColor={accent} />
        ) : (
          <Ionicons name={icon} size={20} color={accent} />
        )}
      </View>
      <Text style={[styles.metricValue, { color: t.textWhite, fontFamily: fonts.display }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: t.textMuted, fontFamily: fonts.medium }]}>{label}</Text>
    </Wrap>
  );
};

const AdminDashboardScreen = props => {
  const { FetchAdminAnalytics, analytics, analytics_loading } = useAdminContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchAdminAnalytics(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchAdminAnalytics(props);
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="Admin Console" subtitle="PLATFORM GOVERNANCE" />

      {analytics_loading && !refreshing && !analytics ? (
        <Loader />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[t.gold]}
              tintColor={t.gold}
            />
          }>
          <View style={styles.grid}>
            <MetricCard
              label="Total Users"
              value={analytics?.total_users || 0}
              icon="people-outline"
              t={t}
              accent="#0284C7"
              bg="#F0F9FF"
            />
            <MetricCard
              label="Merchants"
              value={analytics?.total_merchants || 0}
              icon="storefront-outline"
              t={t}
              accent="#FF5A00"
              bg="#FFF1E6"
            />
            <MetricCard
              label="Pending Approvals"
              value={analytics?.pending_merchants || 0}
              icon="time-outline"
              t={t}
              accent="#D97706"
              bg="#FEFCE8"
              onPress={() => props.navigation.navigate('AdminMerchantsTab')}
            />
            <MetricCard
              label="Active Campaigns"
              value={analytics?.active_campaigns || 0}
              icon="pricetag-outline"
              t={t}
              accent="#7C3AED"
              bg="#F5F3FF"
            />
            <MetricCard
              label="Coupons Issued"
              value={analytics?.total_coupons_issued || 0}
              icon="ticket-outline"
              t={t}
              accent="#FF2E63"
              bg="#FFF1F2"
            />
            <MetricCard
              label="Redemptions"
              value={analytics?.total_redemptions || 0}
              icon="checkmark-done-outline"
              t={t}
              accent="#00B14F"
              bg="#ECFDF5"
            />
          </View>

          <View style={[styles.savingsCard, { backgroundColor: t.surface, borderColor: t.gold }]}>
            <Text style={[styles.savingsLabel, { color: t.gold }]}>
              TOTAL PLATFORM CUSTOMER SAVINGS
            </Text>
            <Text style={[styles.savingsVal, { color: t.textWhite }]}>
              {formatCurrency(analytics?.total_customer_savings || 0)}
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => props.navigation.navigate('AdminModerationTab')}>
              <Text style={[styles.reportsSub, { color: t.textSecondary }]}>
                Open Reports: {analytics?.open_reports || 0} →
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.actionsWrap}>
            <CustomButton
              title="Manage Categories"
              variant="outline"
              icon="grid-outline"
              onPress={() => props.navigation.navigate('AdminCategoriesScreen')}
              style={styles.actionBtn}
            />
            <CustomButton
              title="View Audit Logs"
              variant="outline"
              icon="shield-checkmark-outline"
              onPress={() => props.navigation.navigate('AdminAuditLogsScreen')}
              style={styles.actionBtn}
            />
          </View>
        </ScrollView>
      )}
    </LinearGradient>
  );
};

export default AdminDashboardScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 100 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  metricBox: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricValue: { color: colors.white, fontSize: 22, fontWeight: '900', marginTop: 6 },
  metricLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  savingsCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gold,
    marginTop: 14,
  },
  savingsLabel: { color: colors.gold, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  savingsVal: { color: colors.white, fontSize: 30, fontWeight: '900', marginTop: 4 },
  reportsSub: { color: colors.textSecondary, fontSize: 12, marginTop: 6 },
  actionsWrap: { gap: 12, marginTop: 18 },
  actionBtn: { width: '100%' },
});
