import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Animated,
  Modal,
  Dimensions,
  StatusBar,
  Switch,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import { useMerchantContext } from '../../context/merchant_context';
import GlassCard from '../../Component/GlassCard';
import CustomButton from '../../Component/CustomButton';
import LocaljiLogo from '../../Component/LocaljiLogo';
import LocaljiIcon from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';

const PROFILE_ICON_MAP = {
  'person-outline': 'edit',
  'storefront-outline': 'business',
  'heart-outline': 'save',
  'help-circle-outline': 'help',
  'log-out-outline': 'logout',
};
import { fonts } from '../../Utils/typography';

const { width: SCREEN_W } = Dimensions.get('window');

const ScaleRow = ({ children, onPress, style, disabled = false }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.spring(scale, {
      toValue: 0.98,
      tension: 120,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(scale, {
      toValue: 1,
      tension: 120,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        style={styles.scaleRowTouchable}>
        <View style={styles.scaleRowInner}>{children}</View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ProfileScreen = props => {
  const { user_info, token, setLogout, DeleteAccount, RefreshProfile } = useLoginContext();
  const insets = useSafeAreaInsets();
  const { theme, theme_mode, ToggleThemeMode, notifications_array, FetchNotifications } = useBasicContext();
  const {
    staff_invitations,
    dashboard,
    merchant_profile,
    FetchMerchantDashboard,
    FetchStaffInvitations,
    RespondStaffInvitation,
    respond_invitation_loading,
  } = useMerchantContext();
  const t = theme || colors;
  const [logoutModal, setLogoutModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [supportModal, setSupportModal] = useState(false);

  const isMerchant = user_info?.role === 'merchant';
  const canGoBack = Boolean(props?.navigation?.canGoBack?.()) && props?.route?.name !== 'ProfileTab';

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      FetchStaffInvitations(props);
      FetchNotifications(props);
      RefreshProfile();
      if (user_info?.role === 'merchant') {
        FetchMerchantDashboard(props);
      }
    }, [token, user_info?.role]),
  );
  const unreadCount = (notifications_array || []).filter(n => !n.is_read).length;

  const stats = user_info?.stats || {};
  const totalSaved = Math.round(stats.total_saved ?? 0);
  const couponsClaimed = stats.coupons_claimed ?? 0;
  const couponsRedeemed = stats.coupons_redeemed ?? 0;
  const followedMerchants = stats.followed_merchants ?? 0;
  const reviewsWritten = stats.reviews_written ?? 0;

  const displayName = user_info?.name || 'Aarav Sharma';
  const displayEmail = user_info?.email || 'aarav.sharma@localji.in';
  const displayCity = user_info?.address || user_info?.city || 'Bengaluru';

  const roleLabel =
    user_info?.role === 'merchant' && user_info?.merchant
      ? user_info.merchant.is_owner
        ? 'MERCHANT • OWNER'
        : `MERCHANT • ${(user_info.merchant.role_title || user_info.merchant.role_tier || 'STAFF').toUpperCase()}`
      : (user_info?.role || 'customer').toUpperCase();

  const renderSettingRow = ({
    icon,
    label,
    subtitle,
    onPress,
    danger = false,
    isLast = false,
  }) => (
    <ScaleRow
      onPress={onPress}
      style={[
        !isLast && [styles.settingDivider, { borderBottomColor: t.border }],
      ]}>
      <View style={styles.settingRow}>
        <View
          style={[
            styles.settingIconWrap,
            { backgroundColor: danger ? 'rgba(220, 38, 38, 0.14)' : t.goldFaint },
          ]}>
          {PROFILE_ICON_MAP[icon] ? (
            <LocaljiIcon
              name={PROFILE_ICON_MAP[icon]}
              size={18}
              inkColor={danger ? t.danger : undefined}
              accentColor={danger ? t.danger : undefined}
            />
          ) : (
            <Ionicons
              name={icon}
              size={18}
              color={danger ? t.danger : t.gold}
            />
          )}
        </View>
        <View style={styles.settingTextWrap}>
          <Text
            style={[styles.settingLabel, { color: t.textWhite }, danger && { color: t.danger }]}
            numberOfLines={1}>
            {label}
          </Text>
          {subtitle ? (
            <Text style={[styles.settingSub, { color: t.textMuted }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    </ScaleRow>
  );

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />

      {/* Sticky Top Navigation Bar */}
      <View
        style={[
          styles.stickyNav,
          {
            paddingTop: insets.top + 10,
            backgroundColor: t.surface,
            borderBottomColor: t.border,
          },
        ]}>
        <View style={styles.navLeftRow}>
          {canGoBack ? (
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.navIconBtn, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
              onPress={() => props.navigation.goBack()}>
              <Ionicons name="arrow-back" size={20} color={t.gold} />
            </TouchableOpacity>
          ) : (
            <LocaljiLogo size={34} showWordmark color={t.gold} />
          )}
          <View style={styles.navLeft}>
            <Text style={[styles.navEyebrow, { fontFamily: fonts.heading, color: t.gold }]}>YOUR ACCOUNT</Text>
            <Text style={[styles.navTitle, { fontFamily: fonts.display, color: t.textWhite }]} numberOfLines={1}>
              My Profile
            </Text>
          </View>
        </View>
        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.navIconBtn, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
          onPress={() => props.navigation.navigate('NotificationsScreen')}>
          <LocaljiIcon name="notifications" size={20} />
          {unreadCount > 0 ? (
            <View
              style={{
                position: 'absolute',
                top: -3,
                right: -3,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: t.gold,
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: 3,
              }}>
              <Text style={{ color: '#FFFFFF', fontSize: 9, fontWeight: '900' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}
        bounces
        overScrollMode="always"
        decelerationRate="normal"
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.heroHeaderWrap}>
          {/* Sculpted Avatar Ring */}
          <View style={styles.avatarHaloOuter}>
            <LinearGradient
              colors={['#FC8019', '#FF9E44', '#FFD2A6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatarRing}>
              <View style={[styles.avatarInner, { backgroundColor: t.surface }]}>
                {user_info?.avatar_url ? (
                  <Image
                    source={{ uri: user_info.avatar_url }}
                    style={styles.avatarImg}
                  />
                ) : (
                  <Text style={[styles.avatarText, { color: t.gold }]}>
                    {displayName.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
            </LinearGradient>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.editBadgeBtn, { borderColor: t.background }]}
              onPress={() => props.navigation.navigate('EditProfileScreen')}>
              <LocaljiIcon name="camera" size={14} inkColor="#FFFFFF" accentColor="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <Text style={[styles.name, { color: t.textWhite }]} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={[styles.email, { color: t.textMuted }]} numberOfLines={1}>
            {displayEmail}
          </Text>
          {user_info?.bio ? (
            <Text style={[styles.bioText, { color: t.textSecondary }]} numberOfLines={2}>
              {user_info.bio}
            </Text>
          ) : null}

          <View style={styles.identityPills}>
            <View style={[styles.cityPill, { backgroundColor: t.surface, borderColor: t.border }]}>
              <LocaljiIcon name="location" size={13} />
              <Text style={[styles.cityPillText, { color: t.textWhite }]} numberOfLines={1}>
                {displayCity}
              </Text>
            </View>
            {user_info?.role !== 'customer' ? (
              <View style={[styles.rolePill, { backgroundColor: t.goldFaint, borderColor: t.border }]}>
                <Text style={[styles.rolePillText, { color: t.gold }]} numberOfLines={1}>
                  {roleLabel}
                </Text>
              </View>
            ) : null}
            {isMerchant && (merchant_profile?.business_name || user_info?.merchant?.business_name) ? (
              <View style={[styles.cityPill, { backgroundColor: t.surface, borderColor: t.border }]}>
                <LocaljiIcon name="business" size={13} />
                <Text style={[styles.cityPillText, { color: t.textWhite }]} numberOfLines={1}>
                  {merchant_profile?.business_name || user_info?.merchant?.business_name}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Stats Row */}
        {isMerchant ? (
          <View style={styles.statsRow}>
            <ScaleRow
              style={styles.statCol}
              onPress={() => props.navigation.navigate('MainTab', { screen: 'CampaignsTab' })}>
              <GlassCard style={styles.statCard}>
                <Text style={[styles.statValue, { color: t.gold }]}>
                  {dashboard?.active_campaigns ?? 0}
                </Text>
                <Text style={[styles.statLabel, { color: t.textMuted }]} numberOfLines={1}>
                  Active Deals
                </Text>
              </GlassCard>
            </ScaleRow>
            <ScaleRow
              style={styles.statCol}
              onPress={() => props.navigation.navigate('MainTab', { screen: 'MerchantDashTab' })}>
              <GlassCard style={styles.statCard}>
                <Text style={[styles.statValue, { color: t.textWhite }]}>
                  {dashboard?.total_redeemed ?? 0}
                </Text>
                <Text style={[styles.statLabel, { color: t.textMuted }]} numberOfLines={1}>
                  Redeemed
                </Text>
              </GlassCard>
            </ScaleRow>
            <ScaleRow
              style={styles.statCol}
              onPress={() => props.navigation.navigate('MainTab', { screen: 'MerchantDashTab' })}>
              <GlassCard style={styles.statCard}>
                <Text style={[styles.statValue, { color: t.textWhite }]}>
                  {dashboard?.total_views ?? 0}
                </Text>
                <Text style={[styles.statLabel, { color: t.textMuted }]} numberOfLines={1}>
                  Store Views
                </Text>
              </GlassCard>
            </ScaleRow>
          </View>
        ) : (
          <View style={styles.statsRow}>
            <ScaleRow
              style={styles.statCol}
              onPress={() => props.navigation.navigate('SavingsScreen')}>
              <GlassCard style={styles.statCard}>
                <Text style={[styles.statValue, { color: t.gold }]}>
                  ₹{totalSaved}
                </Text>
                <Text style={[styles.statLabel, { color: t.textMuted }]} numberOfLines={1}>
                  Total Saved
                </Text>
              </GlassCard>
            </ScaleRow>
            <ScaleRow
              style={styles.statCol}
              onPress={() => props.navigation.navigate('MainTab', { screen: 'WalletTab' })}>
              <GlassCard style={styles.statCard}>
                <Text style={[styles.statValue, { color: t.textWhite }]}>{couponsClaimed}</Text>
                <Text style={[styles.statLabel, { color: t.textMuted }]} numberOfLines={1}>
                  Vouchers
                </Text>
              </GlassCard>
            </ScaleRow>
            <ScaleRow
              style={styles.statCol}
              onPress={() => props.navigation.navigate('FollowingMerchantsScreen')}>
              <GlassCard style={styles.statCard}>
                <Text style={[styles.statValue, { color: t.textWhite }]}>{followedMerchants}</Text>
                <Text style={[styles.statLabel, { color: t.textMuted }]} numberOfLines={1}>
                  Following
                </Text>
              </GlassCard>
            </ScaleRow>
          </View>
        )}

        {/* Pending Staff Invitations (if any) */}
        {(staff_invitations || []).length > 0 ? (
          <GlassCard peach style={styles.inviteCard}>
            <View style={styles.inviteHeader}>
              <Ionicons name="briefcase-outline" size={18} color="#FF6200" />
              <Text style={styles.inviteHeading}>
                PENDING STAFF INVITATIONS ({staff_invitations.length})
              </Text>
            </View>
            {staff_invitations.map(inv => (
              <View key={inv.id} style={styles.inviteItem}>
                <Text style={styles.inviteBiz}>{inv.business_name}</Text>
                <Text style={styles.inviteMeta}>
                  Role: {inv.role_title} ({inv.role_tier === 'manager' ? 'Manager' : 'Staff'}) • Invited by{' '}
                  {inv.invited_by_name || 'Owner'}
                </Text>
                <View style={styles.inviteActions}>
                  <CustomButton
                    title="Decline"
                    variant="outline"
                    onPress={() => RespondStaffInvitation(inv.id, 'decline', props)}
                    disabled={respond_invitation_loading}
                    style={styles.inviteBtn}
                  />
                  <CustomButton
                    title="Accept"
                    onPress={() => RespondStaffInvitation(inv.id, 'accept', props)}
                    loading={respond_invitation_loading}
                    style={styles.inviteBtn}
                  />
                </View>
              </View>
            ))}
          </GlassCard>
        ) : null}

        {/* Grouped Settings: Account */}
        <Text style={styles.sectionTitle}>ACCOUNT</Text>
        <GlassCard style={styles.groupCard}>
          {renderSettingRow({
            icon: 'person-outline',
            label: 'Edit Profile & Bio',
            subtitle: 'Update name, photo, city and address',
            onPress: () => props.navigation.navigate('EditProfileScreen'),
          })}
          {renderSettingRow({
            icon: 'key-outline',
            label: 'Change Password',
            subtitle: 'Update your account security credentials',
            onPress: () => props.navigation.navigate('ChangePasswordScreen'),
            isLast: user_info?.role !== 'customer',
          })}
          {user_info?.role === 'customer'
            ? renderSettingRow({
                icon: 'storefront-outline',
                label: 'Register Your Business',
                subtitle: 'Become a Localji merchant partner',
                onPress: () => props.navigation.navigate('MerchantRegisterScreen'),
                isLast: true,
              })
            : null}
        </GlassCard>

        {/* Grouped Settings: Preferences */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>PREFERENCES</Text>
        <GlassCard style={[styles.groupCard, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View
            style={[
              styles.settingRow,
              user_info?.role === 'customer' && styles.settingDivider,
              { borderBottomColor: t.border },
            ]}>
            <View style={[styles.settingIconWrap, { backgroundColor: t.goldFaint }]}>
              <Ionicons
                name={theme_mode === 'dark' ? 'moon' : 'sunny-outline'}
                size={18}
                color={t.gold}
              />
            </View>
            <View style={styles.settingTextWrap}>
              <Text style={[styles.settingLabel, { color: t.textWhite }]} numberOfLines={1}>
                Dark Mode
              </Text>
              <Text style={[styles.settingSub, { color: t.textMuted }]} numberOfLines={1}>
                {theme_mode === 'dark' ? 'Sleek dark theme enabled' : 'Switch to dark theme'}
              </Text>
            </View>
            <Switch
              value={theme_mode === 'dark'}
              onValueChange={val => ToggleThemeMode(val ? 'dark' : 'light')}
              trackColor={{ false: '#D1D5DB', true: 'rgba(252, 128, 25, 0.45)' }}
              thumbColor={theme_mode === 'dark' ? t.gold : '#FFFFFF'}
            />
          </View>
          {user_info?.role === 'customer'
            ? renderSettingRow({
                icon: 'heart-outline',
                label: 'Deal Interests & Categories',
                subtitle:
                  (user_info?.interests || []).length > 0
                    ? `${user_info.interests.length} categories selected`
                    : 'Personalize your local deal feed',
                onPress: () =>
                  props.navigation.navigate('OnboardingInterests', { fromProfile: true }),
                isLast: true,
              })
            : null}
        </GlassCard>

        {/* Grouped Settings: Support */}
        <Text style={styles.sectionTitle}>SUPPORT</Text>
        <GlassCard style={styles.groupCard}>
          {renderSettingRow({
            icon: 'help-circle-outline',
            label: 'Help & Support',
            subtitle: 'FAQs, voucher redemption guide & contact',
            onPress: () => setSupportModal(true),
          })}
          {renderSettingRow({
            icon: 'trash-outline',
            label: 'Delete Account',
            subtitle: 'Permanently remove your account & data',
            onPress: () => setDeleteModal(true),
            danger: true,
            isLast: true,
          })}
        </GlassCard>

        {/* Dedicated Logout Pill Card */}
        <ScaleRow onPress={() => setLogoutModal(true)}>
          <GlassCard style={[styles.logoutCard, { backgroundColor: t.surface, borderColor: 'rgba(220, 38, 38, 0.35)' }]}>
            <LocaljiIcon name="logout" size={20} inkColor={t.danger} accentColor={t.danger} />
            <Text style={[styles.logoutText, { color: t.danger }]}>Log Out</Text>
          </GlassCard>
        </ScaleRow>

        <Text style={[styles.versionText, { color: t.textMuted }]}>Localji • Version 1.0.0</Text>
      </ScrollView>

      {/* Support Modal */}
      <Modal visible={supportModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <GlassCard style={styles.modalCard}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>Localji Help &amp; Support</Text>
            <Text style={[styles.modalSub, { color: t.textMuted }]}>
              Need help redeeming a voucher or managing your account? Show your active QR code from the Wallet tab at checkout. For support, contact support@localji.in.
            </Text>
            <CustomButton title="Got It" onPress={() => setSupportModal(false)} />
          </GlassCard>
        </View>
      </Modal>

      {/* Logout Modal */}
      <Modal visible={logoutModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <GlassCard style={styles.modalCard}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>Log Out</Text>
            <Text style={[styles.modalSub, { color: t.textMuted }]}>
              Are you sure you want to sign out of Localji?
            </Text>
            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setLogoutModal(false)}
                style={styles.modalBtn}
              />
              <CustomButton
                title="Log Out"
                variant="danger"
                onPress={() => {
                  setLogoutModal(false);
                  setLogout(props);
                }}
                style={styles.modalBtn}
              />
            </View>
          </GlassCard>
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal visible={deleteModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <GlassCard style={styles.modalCard}>
            <Text style={[styles.modalTitle, { color: t.danger }]}>
              Permanently Delete Account?
            </Text>
            <Text style={[styles.modalSub, { color: t.textMuted }]}>
              This will permanently remove your account, coupons, and history from the database. This action cannot be undone.
            </Text>
            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setDeleteModal(false)}
                style={styles.modalBtn}
              />
              <CustomButton
                title="Delete Forever"
                variant="danger"
                onPress={() => {
                  setDeleteModal(false);
                  DeleteAccount(props);
                }}
                style={styles.modalBtn}
              />
            </View>
          </GlassCard>
        </View>
      </Modal>
    </View>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  stickyNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 130, 40, 0.16)',
  },
  navLeftRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  navLogo: { width: 40, height: 30 },
  navLeft: { flex: 1 },
  navEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: '#FF6200',
  },
  navTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A1512',
    letterSpacing: -0.3,
  },
  navIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 120,
  },
  heroHeaderWrap: {
    alignItems: 'center',
    paddingVertical: 14,
    marginBottom: 8,
  },
  avatarGlowWrap: {
    position: 'absolute',
    top: -28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarHaloOuter: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    padding: 3.5,
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.20,
    shadowRadius: 16,
    elevation: 5,
  },
  avatarInner: {
    flex: 1,
    borderRadius: 45,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FF6200',
  },
  editBadgeBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FF6200',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1A1512',
    letterSpacing: -0.3,
  },
  email: {
    fontSize: 13,
    color: '#6E6259',
    marginTop: 3,
  },
  bioText: {
    fontSize: 13,
    color: '#4B5563',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
    paddingHorizontal: 16,
  },
  identityPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 18,
    maxWidth: SCREEN_W * 0.6,
  },
  cityPillText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1512',
  },
  rolePill: {
    backgroundColor: 'rgba(255, 98, 0, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 98, 0, 0.28)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 18,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FF6200',
    letterSpacing: 0.7,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statCol: { flex: 1 },
  scaleRowTouchable: { width: '100%' },
  scaleRowInner: { width: '100%' },
  statCard: {
    width: '100%',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1A1512',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6E6259',
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: '#6E6259',
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: 16,
    padding: 0,
    overflow: 'hidden',
    marginBottom: 18,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  settingDivider: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 130, 40, 0.12)',
  },
  settingIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingTextWrap: {
    flex: 1,
    flexShrink: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1512',
  },
  settingSub: {
    fontSize: 12,
    color: '#6E6259',
    marginTop: 2,
  },
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 15,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#DC2626',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#8C7E74',
    marginTop: 16,
  },
  inviteCard: {
    borderRadius: 24,
    padding: 16,
    marginBottom: 18,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  inviteHeading: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#FF6200',
  },
  inviteItem: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 130, 40, 0.15)',
  },
  inviteBiz: { fontSize: 16, fontWeight: '800', color: '#1A1512' },
  inviteMeta: { fontSize: 12, color: '#6E6259', marginTop: 3 },
  inviteActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  inviteBtn: { flex: 1 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 24,
    padding: 22,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1A1512', marginBottom: 8 },
  modalSub: { fontSize: 14, color: '#6E6259', marginBottom: 18, lineHeight: 20 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
