import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import Loader from '../../Component/Loader';
import colors from '../../Utils/colors';
import { formatCurrency, formatDate } from '../../Utils/validation';

const StatBox = ({ label, value, icon }) => (
  <View style={styles.statBox}>
    <Ionicons name={icon} size={22} color={colors.gold} />
    <Text style={styles.statVal}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const MerchantDashboardScreen = props => {
  const {
    FetchMerchantDashboard,
    dashboard,
    merchant_profile,
    recent_activity,
    dashboard_loading,
  } = useMerchantContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchMerchantDashboard(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchMerchantDashboard(props);
    setRefreshing(false);
  };

  if (dashboard_loading && !refreshing && !dashboard && !merchant_profile) {
    return (
      <LinearGradient colors={colors.gradient} style={styles.container}>
        <CustomHeader title="Merchant Hub" subtitle="ANALYTICS & OVERVIEW" />
        <Loader />
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title={merchant_profile?.business_name || 'Merchant Hub'}
        subtitle="MERCHANT ANALYTICS"
        rightIcon="settings-outline"
        onRightPress={() => props.navigation.navigate('MerchantSettingsScreen')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.gold]}
            tintColor={colors.gold}
          />
        }>
        {!merchant_profile ? (
          <View style={styles.alertCard}>
            <Text style={styles.alertTitle}>Complete Business Registration</Text>
            <Text style={styles.alertSub}>
              Register your local business to start publishing coupon campaigns.
            </Text>
            <CustomButton
              title="Register Business"
              onPress={() => props.navigation.navigate('MerchantRegisterScreen')}
              style={styles.alertBtn}
            />
          </View>
        ) : merchant_profile.status !== 'approved' ? (
          <View style={styles.alertCard}>
            <Text style={styles.alertTitle}>
              Account Status: {merchant_profile.status.toUpperCase()}
            </Text>
            <Text style={styles.alertSub}>
              {merchant_profile.status === 'pending'
                ? 'Your business is awaiting admin verification. You can publish campaigns once approved.'
                : 'Your merchant account is currently restricted. Please contact Localji support.'}
            </Text>
          </View>
        ) : null}

        {dashboard ? (
          <>
            <View style={styles.grid}>
              <StatBox label="Offer Views" value={dashboard.total_views} icon="eye-outline" />
              <StatBox label="Coupons Issued" value={dashboard.total_issued} icon="ticket-outline" />
              <StatBox
                label="Redeemed"
                value={dashboard.total_redeemed}
                icon="checkmark-done-outline"
              />
              <StatBox
                label="Redemption Rate"
                value={`${dashboard.redemption_rate}%`}
                icon="stats-chart-outline"
              />
            </View>

            <View style={styles.summaryStrip}>
              <Text style={styles.stripText}>
                Active Campaigns: {dashboard.active_campaigns}
              </Text>
              <Text style={styles.stripText}>
                Discounts Given: {formatCurrency(dashboard.total_discount_given)}
              </Text>
            </View>

            <View style={styles.quickRow}>
              <CustomButton
                title="Scan QR"
                icon="qr-code-outline"
                onPress={() => props.navigation.navigate('ScannerTab')}
                style={styles.quickBtn}
              />
              <CustomButton
                title="New Campaign"
                variant="outline"
                icon="add-circle-outline"
                onPress={() =>
                  props.navigation.navigate('AddEditCampaignScreen', { campaign: null })
                }
                style={styles.quickBtn}
              />
            </View>

            <Text style={styles.sectionTitle}>RECENT REDEMPTIONS</Text>
            {recent_activity?.length === 0 ? (
              <Text style={styles.emptyActivity}>No redemptions recorded yet.</Text>
            ) : (
              recent_activity.map(item => (
                <View key={item.id} style={styles.activityCard}>
                  <View style={styles.activityLeft}>
                    <Text style={styles.activityTitle}>{item.campaign_title}</Text>
                    <Text style={styles.activitySub}>
                      {item.customer_name} • {item.coupon_code}
                    </Text>
                    <Text style={styles.activityDate}>{formatDate(item.redeemed_at)}</Text>
                  </View>
                  <View style={styles.activityRight}>
                    <Text style={styles.activityAmt}>
                      -{formatCurrency(item.actual_discount)}
                    </Text>
                    <Text style={styles.activityBill}>
                      Bill {formatCurrency(item.purchase_amount)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </>
        ) : null}
      </ScrollView>
    </LinearGradient>
  );
};

export default MerchantDashboardScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 100 },
  alertCard: {
    backgroundColor: 'rgba(243, 156, 18, 0.14)',
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  alertTitle: { color: colors.warning, fontSize: 15, fontWeight: '800' },
  alertSub: { color: colors.textSecondary, fontSize: 13, marginTop: 6, lineHeight: 18 },
  alertBtn: { marginTop: 12 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  statBox: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  statVal: { color: colors.white, fontSize: 22, fontWeight: '900', marginTop: 6 },
  statLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stripText: { color: colors.gold, fontSize: 13, fontWeight: '700' },
  quickRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  quickBtn: { flex: 1 },
  sectionTitle: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 22,
    marginBottom: 8,
  },
  emptyActivity: { color: colors.textMuted, fontSize: 13 },
  activityCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activityLeft: { flex: 1 },
  activityTitle: { color: colors.white, fontSize: 14, fontWeight: '700' },
  activitySub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  activityDate: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
  activityRight: { alignItems: 'flex-end', justifyContent: 'center' },
  activityAmt: { color: colors.success, fontSize: 14, fontWeight: '800' },
  activityBill: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
});
