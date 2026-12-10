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

const StatBox = ({ label, value, icon, t }) => (
  <View style={[styles.statBox, { backgroundColor: t.surface, borderColor: t.border }]}>
    <View style={[styles.statIconCircle, { backgroundColor: t.goldFaint }]}>
      <Ionicons name={icon} size={20} color={t.gold} />
    </View>
    <Text style={[styles.statVal, { color: t.textWhite }]}>{value}</Text>
    <Text style={[styles.statLabel, { color: t.textMuted }]}>{label}</Text>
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
      <LinearGradient colors={t.gradient} style={styles.container}>
        <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
        <CustomHeader title="Merchant Hub" subtitle="ANALYTICS & OVERVIEW" />
        <Loader />
      </LinearGradient>
    );
  }

  const roleLabel = merchant_profile?.is_owner
    ? 'OWNER'
    : (merchant_profile?.role_title || merchant_profile?.role_tier || 'STAFF').toUpperCase();
  const canManageCampaigns = Boolean(
    merchant_profile?.is_owner || merchant_profile?.can_manage_campaigns,
  );
  const canScanQr = merchant_profile ? Boolean(merchant_profile.can_scan_qr) : true;

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title={merchant_profile?.business_name || 'Merchant Hub'}
        subtitle={`MERCHANT ANALYTICS • ${roleLabel}`}
        rightIcon="settings-outline"
        onRightPress={() => props.navigation.navigate('MerchantSettingsScreen')}
      />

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
        {!merchant_profile ? (
          <View style={[styles.alertCard, { borderColor: t.warning }]}>
            <Text style={[styles.alertTitle, { color: t.warning }]}>Complete Business Registration</Text>
            <Text style={[styles.alertSub, { color: t.textSecondary }]}>
              Register your local business to start publishing coupon campaigns.
            </Text>
            <CustomButton
              title="Register Business"
              onPress={() => props.navigation.navigate('MerchantRegisterScreen')}
              style={styles.alertBtn}
            />
          </View>
        ) : merchant_profile.status !== 'approved' ? (
          <View style={[styles.alertCard, { borderColor: t.warning }]}>
            <Text style={[styles.alertTitle, { color: t.warning }]}>
              Account Status: {merchant_profile.status.toUpperCase()}
            </Text>
            <Text style={[styles.alertSub, { color: t.textSecondary }]}>
              {merchant_profile.status === 'pending'
                ? 'Your business is awaiting admin verification. You can publish campaigns once approved.'
                : 'Your merchant account is currently restricted. Please contact Localji support.'}
            </Text>
          </View>
        ) : null}

        {dashboard ? (
          <>
            <View style={styles.grid}>
              <StatBox label="Offer Views" value={dashboard.total_views} icon="eye-outline" t={t} />
              <StatBox label="Coupons Issued" value={dashboard.total_issued} icon="ticket-outline" t={t} />
              <StatBox
                label="Redeemed"
                value={dashboard.total_redeemed}
                icon="checkmark-done-outline"
                t={t}
              />
              <StatBox
                label="Redemption Rate"
                value={`${dashboard.redemption_rate}%`}
                icon="stats-chart-outline"
                t={t}
              />
            </View>

            <View style={[styles.summaryStrip, { backgroundColor: t.surface, borderColor: t.border }]}>
              <Text style={[styles.stripText, { color: t.gold }]}>
                Active Campaigns: {dashboard.active_campaigns}
              </Text>
              <Text style={[styles.stripText, { color: t.gold }]}>
                Discounts Given: {formatCurrency(dashboard.total_discount_given)}
              </Text>
            </View>

            <View style={styles.quickRow}>
              {canScanQr ? (
                <CustomButton
                  title="Scan QR"
                  icon="qr-code-outline"
                  onPress={() => props.navigation.navigate('ScannerTab')}
                  style={styles.quickBtn}
                />
              ) : null}
              {canManageCampaigns ? (
                <CustomButton
                  title="New Campaign"
                  variant="outline"
                  icon="add-circle-outline"
                  onPress={() =>
                    props.navigation.navigate('AddEditCampaignScreen', { campaign: null })
                  }
                  style={styles.quickBtn}
                />
              ) : null}
            </View>

            <Text style={[styles.sectionTitle, { color: t.gold }]}>RECENT REDEMPTIONS</Text>
            {recent_activity?.length === 0 ? (
              <Text style={[styles.emptyActivity, { color: t.textMuted }]}>
                No redemptions recorded yet.
              </Text>
            ) : (
              recent_activity.map(item => (
                <View
                  key={item.id}
                  style={[styles.activityCard, { backgroundColor: t.surface, borderColor: t.border }]}>
                  <View style={styles.activityLeft}>
                    <Text style={[styles.activityTitle, { color: t.textWhite }]}>
                      {item.campaign_title}
                    </Text>
                    <Text style={[styles.activitySub, { color: t.textSecondary }]}>
                      {item.customer_name} • {item.coupon_code}
                    </Text>
                    <Text style={[styles.activityDate, { color: t.textMuted }]}>
                      {formatDate(item.redeemed_at)}
                    </Text>
                  </View>
                  <View style={styles.activityRight}>
                    <Text style={[styles.activityAmt, { color: t.success }]}>
                      -{formatCurrency(item.actual_discount)}
                    </Text>
                    <Text style={[styles.activityBill, { color: t.textMuted }]}>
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
    backgroundColor: 'rgba(243, 156, 18, 0.12)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  alertTitle: { fontSize: 15, fontWeight: '800' },
  alertSub: { fontSize: 13, marginTop: 6, lineHeight: 18 },
  alertBtn: { marginTop: 12 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  statBox: {
    width: '48%',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  statIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statVal: { fontSize: 22, fontWeight: '900', marginTop: 8 },
  statLabel: { fontSize: 12, marginTop: 2, fontWeight: '600' },
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
  },
  stripText: { fontSize: 13, fontWeight: '700' },
  quickRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  quickBtn: { flex: 1 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginTop: 22,
    marginBottom: 8,
  },
  emptyActivity: { fontSize: 13 },
  activityCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 14,
    padding: 14,
    marginTop: 8,
    borderWidth: 1,
  },
  activityLeft: { flex: 1 },
  activityTitle: { fontSize: 14, fontWeight: '700' },
  activitySub: { fontSize: 12, marginTop: 2 },
  activityDate: { fontSize: 11, marginTop: 3 },
  activityRight: { alignItems: 'flex-end', justifyContent: 'center' },
  activityAmt: { fontSize: 14, fontWeight: '800' },
  activityBill: { fontSize: 11, marginTop: 2 },
});
