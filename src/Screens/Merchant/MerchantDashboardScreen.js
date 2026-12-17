import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFocusEffect } from '@react-navigation/native';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import { useLoginContext } from '../../context/login_context';
import LocaljiLogo from '../../Component/LocaljiLogo';
import CustomButton from '../../Component/CustomButton';
import ReviewCard from '../../Component/ReviewCard';
import Loader from '../../Component/Loader';
import LocaljiIcon from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';
import { ACCEPT_HEADER, BASE_URL } from '../../Utils/baseUrl';
import { formatCurrency, formatDate } from '../../Utils/validation';
import { fonts } from '../../Utils/typography';

const STAT_ICON_MAP = {
  'pricetag-outline': 'offers',
  'pricetags-outline': 'offers',
  'ticket-outline': 'coupons',
  'checkmark-done-outline': 'redemptions',
  'checkmark-circle-outline': 'verified',
  'eye-outline': 'explore',
  'cash-outline': 'savings',
  'star-outline': 'rate',
  'people-outline': 'customer',
};

const StatBox = ({ label, value, icon, t, accent, bg }) => {
  const mapped = STAT_ICON_MAP[icon];
  const resolvedAccent = accent || t?.gold || '#FF5A00';
  const resolvedBg =
    t?.mode === 'dark'
      ? `${resolvedAccent}24`
      : bg || t?.goldFaint || '#FFF1E6';
  return (
    <View style={[styles.statBox, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={[styles.statIconCircle, { backgroundColor: resolvedBg }]}>
        {mapped ? (
          <LocaljiIcon name={mapped} size={20} accentColor={resolvedAccent} />
        ) : (
          <Ionicons name={icon} size={20} color={resolvedAccent} />
        )}
      </View>
      <Text style={[styles.statVal, { color: t.textWhite, fontFamily: fonts.display }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: t.textMuted, fontFamily: fonts.medium }]}>{label}</Text>
    </View>
  );
};

const MerchantDashboardScreen = props => {
  const {
    FetchMerchantDashboard,
    dashboard,
    merchant_profile,
    recent_activity,
    dashboard_loading,
  } = useMerchantContext();
  const { theme, notifications_array, FetchNotifications } = useBasicContext();
  const { user_info } = useLoginContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);
  const [merchantReviews, setMerchantReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState(null);
  const unreadNotifications = (notifications_array || []).filter(n => !n.is_read).length;

  const fetchMerchantReviews = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.get(`${BASE_URL}merchant/reviews`, {
        headers: { Accept: ACCEPT_HEADER, Authorization: `Bearer ${token}` },
      });
      if (res?.data?.success === 1) {
        setMerchantReviews(res.data.data?.reviews || []);
        setRatingSummary(res.data.data?.rating_summary || null);
      }
    } catch (_err) {
      // ignore if merchant profile not yet registered
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      FetchMerchantDashboard(props);
      FetchNotifications(props);
      fetchMerchantReviews();
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      FetchMerchantDashboard(props),
      FetchNotifications(props),
      fetchMerchantReviews(),
    ]);
    setRefreshing(false);
  };

  const roleLabel = !merchant_profile
    ? 'ONBOARDING'
    : merchant_profile?.is_owner
    ? 'OWNER'
    : (merchant_profile?.role_title || merchant_profile?.role_tier || 'STAFF').toUpperCase();

  const renderTopHeader = () => (
    <View
      style={[
        styles.topHeader,
        {
          paddingTop: insets.top + 8,
          backgroundColor: t.surface,
          borderBottomColor: t.border,
        },
      ]}>
      <View style={styles.headerRow}>
        <LocaljiLogo size={34} showWordmark color={t.gold} />
        <View style={styles.greetingWrap}>
          <Text style={[styles.greeting, { color: t.textWhite }]} numberOfLines={1} ellipsizeMode="tail">
            {merchant_profile?.business_name ||
              (user_info?.name?.split(' ')[0] ? `Hi, ${user_info.name.split(' ')[0]}` : 'Merchant Hub')}
          </Text>
          <Text style={[styles.roleSub, { color: t.gold }]} numberOfLines={1}>
            MERCHANT • {roleLabel}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.notifBtn, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
          onPress={() => props.navigation.navigate('NotificationsScreen')}>
          <LocaljiIcon name="notifications" size={19} />
          {unreadNotifications > 0 ? (
            <View style={[styles.notifBadge, { backgroundColor: t.gold }]}>
              <Text style={styles.notifBadgeText}>
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.profileBtn}
          onPress={() => props.navigation.navigate('ProfileScreen')}>
          {user_info?.avatar_url ? (
            <Image source={{ uri: user_info.avatar_url }} style={styles.profileAvatarImg} />
          ) : (
            <Text style={styles.profileAvatarText}>
              {(user_info?.name || 'M').charAt(0).toUpperCase()}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  if (dashboard_loading && !refreshing && !dashboard && !merchant_profile) {
    return (
      <LinearGradient colors={t.gradient} style={styles.container}>
        <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
        {renderTopHeader()}
        <Loader />
      </LinearGradient>
    );
  }
  const canManageCampaigns = Boolean(
    merchant_profile?.is_owner || merchant_profile?.can_manage_campaigns,
  );
  const canScanQr = merchant_profile ? Boolean(merchant_profile.can_scan_qr) : true;

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      {renderTopHeader()}

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 110 + insets.bottom }]}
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
            <Text style={[styles.sectionTitle, { color: t.gold }]}>CUSTOMER REVIEWS</Text>
            {ratingSummary && ratingSummary.total_reviews > 0 ? (
              <View style={[styles.reviewSummaryBox, { backgroundColor: t.surface, borderColor: t.border }]}>
                <Ionicons name="star" size={20} color={t.gold} />
                <Text style={[styles.reviewAvgText, { color: t.textWhite }]}>
                  {ratingSummary.average_rating} / 5
                </Text>
                <Text style={[styles.reviewCountText, { color: t.textMuted }]}>
                  ({ratingSummary.total_reviews} {ratingSummary.total_reviews === 1 ? 'review' : 'reviews'})
                </Text>
              </View>
            ) : null}
            {merchantReviews.length === 0 ? (
              <Text style={[styles.emptyActivity, { color: t.textMuted }]}>
                No customer reviews yet.
              </Text>
            ) : (
              merchantReviews.map(rev => <ReviewCard key={`mrev-${rev.id}`} item={rev} />)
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
  topHeader: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  greetingWrap: {
    flex: 1,
    minWidth: 0,
  },
  greeting: {
    fontSize: 15,
    fontWeight: '800',
  },
  roleSub: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 1,
  },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  notifBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FC8019',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  profileAvatarImg: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  profileAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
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
  reviewSummaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  reviewAvgText: { fontSize: 16, fontWeight: '900' },
  reviewCountText: { fontSize: 13, fontWeight: '600' },
});
