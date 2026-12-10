import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Switch,
  Modal,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import { useMerchantContext } from '../../context/merchant_context';
import CustomButton from '../../Component/CustomButton';
import colors from '../../Utils/colors';

const ProfileScreen = props => {
  const { user_info, setLogout, DeleteAccount, RefreshProfile } = useLoginContext();
  const { theme_mode, theme, ToggleThemeMode } = useBasicContext();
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

  useFocusEffect(
    useCallback(() => {
      FetchStaffInvitations(props);
      RefreshProfile();
      if (user_info?.role === 'merchant') {
        FetchMerchantDashboard(props);
      }
    }, [user_info?.role]),
  );

  const stats = user_info?.stats || {};
  const totalSaved = Math.round(stats.total_saved ?? 0);
  const couponsClaimed = stats.coupons_claimed ?? 0;
  const couponsRedeemed = stats.coupons_redeemed ?? 0;
  const followedMerchants = stats.followed_merchants ?? 0;
  const favoriteOffers = stats.favorite_offers ?? 0;
  const reviewsWritten = stats.reviews_written ?? 0;

  const displayName = user_info?.name || 'Aarav Sharma';
  const displayEmail = user_info?.email || 'aarav.sharma@localji.in';
  const displayHandle = `@${displayEmail.split('@')[0]}`;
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
    rightElement = null,
    isLast = false,
  }) => (
    <TouchableOpacity
      activeOpacity={rightElement ? 1 : 0.72}
      disabled={Boolean(rightElement)}
      style={[
        styles.settingRow,
        !isLast && { borderBottomWidth: 1, borderBottomColor: t.border },
      ]}
      onPress={onPress}>
      <View
        style={[
          styles.settingIconWrap,
          {
            backgroundColor: danger ? 'rgba(231, 76, 60, 0.12)' : t.goldFaint,
          },
        ]}>
        <Ionicons
          name={icon}
          size={18}
          color={danger ? t.danger : t.gold}
        />
      </View>
      <View style={styles.settingTextWrap}>
        <Text style={[styles.settingLabel, { color: danger ? t.danger : t.textWhite }]}>
          {label}
        </Text>
        {subtitle ? (
          <Text style={[styles.settingSub, { color: t.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightElement || <Ionicons name="chevron-forward" size={18} color={t.textMuted} />}
    </TouchableOpacity>
  );

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />

      {/* Sticky Top Navigation Bar */}
      <View
        style={[
          styles.stickyNav,
          { backgroundColor: t.themecolor, borderBottomColor: t.border },
        ]}>
        <View style={styles.navLeft}>
          <Text style={[styles.navEyebrow, { color: t.gold }]}>LOCALJI ACCOUNT</Text>
          <Text style={[styles.navTitle, { color: t.textWhite }]}>My Profile</Text>
        </View>
        <View style={styles.navActions}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.navIconBtn, { backgroundColor: t.surface, borderColor: t.border }]}
            onPress={() => props.navigation.navigate('NotificationsScreen')}>
            <Ionicons name="notifications-outline" size={20} color={t.gold} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.navIconBtn, { backgroundColor: t.surface, borderColor: t.border }]}
            onPress={() => props.navigation.navigate('EditProfileScreen')}>
            <Ionicons name="create-outline" size={20} color={t.gold} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {/* Profile Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={styles.summaryTopRow}>
            {user_info?.avatar_url ? (
              <Image
                source={{ uri: user_info.avatar_url }}
                style={[styles.avatarImg, { borderColor: t.gold }]}
              />
            ) : (
              <View style={[styles.avatar, { backgroundColor: t.gold }]}>
                <Text style={[styles.avatarText, { color: t.onGold || '#101114' }]}>
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.identityBlock}>
              <Text style={[styles.name, { color: t.textWhite }]} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={[styles.handle, { color: t.gold }]} numberOfLines={1}>
                {displayHandle}
              </Text>
              <Text style={[styles.email, { color: t.textMuted }]} numberOfLines={1}>
                {displayEmail}
              </Text>
            </View>
          </View>

          {user_info?.bio ? (
            <Text style={[styles.bioText, { color: t.textSecondary }]}>
              {user_info.bio}
            </Text>
          ) : null}

          <View style={styles.summaryMetaRow}>
            <View style={[styles.metaPill, { backgroundColor: t.background, borderColor: t.border }]}>
              <Ionicons name="location-outline" size={13} color={t.gold} />
              <Text style={[styles.metaPillText, { color: t.textSecondary }]} numberOfLines={1}>
                {displayCity}
              </Text>
            </View>
            <View style={[styles.metaPill, { backgroundColor: t.goldFaint, borderColor: t.goldMuted }]}>
              <Text style={[styles.rolePillText, { color: t.gold }]}>{roleLabel}</Text>
            </View>
            {isMerchant && (merchant_profile?.business_name || user_info?.merchant?.business_name) ? (
              <View style={[styles.metaPill, { backgroundColor: t.background, borderColor: t.border }]}>
                <Ionicons name="storefront-outline" size={13} color={t.gold} />
                <Text style={[styles.metaPillText, { color: t.textWhite }]} numberOfLines={1}>
                  {merchant_profile?.business_name || user_info?.merchant?.business_name}
                </Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            activeOpacity={0.82}
            style={[styles.editProfileBtn, { backgroundColor: t.gold }]}
            onPress={() => props.navigation.navigate('EditProfileScreen')}>
            <Ionicons name="person-outline" size={16} color={t.onGold || '#101114'} />
            <Text style={[styles.editProfileBtnText, { color: t.onGold || '#101114' }]}>
              Edit Profile
            </Text>
          </TouchableOpacity>
        </View>

        {/* 3-Item Summary Strip */}
        {isMerchant ? (
          <View style={[styles.stripCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.stripItem}
              onPress={() => props.navigation.navigate('CampaignsTab')}>
              <Text style={[styles.stripValue, { color: t.gold }]}>
                {dashboard?.active_campaigns ?? 0}
              </Text>
              <Text style={[styles.stripLabel, { color: t.textMuted }]}>Active Deals</Text>
            </TouchableOpacity>

            <View style={[styles.stripDivider, { backgroundColor: t.border }]} />

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.stripItem}
              onPress={() => props.navigation.navigate('MerchantDashTab')}>
              <Text style={[styles.stripValue, { color: t.textWhite }]}>
                {dashboard?.total_redeemed ?? 0}
              </Text>
              <Text style={[styles.stripLabel, { color: t.textMuted }]}>Redeemed</Text>
            </TouchableOpacity>

            <View style={[styles.stripDivider, { backgroundColor: t.border }]} />

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.stripItem}
              onPress={() => props.navigation.navigate('MerchantDashTab')}>
              <Text style={[styles.stripValue, { color: t.textWhite }]}>
                {dashboard?.total_views ?? 0}
              </Text>
              <Text style={[styles.stripLabel, { color: t.textMuted }]}>Store Views</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.stripCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.stripItem}
              onPress={() =>
                props.navigation.navigate(
                  user_info?.role === 'customer' ? 'SavingsTab' : 'ProfileTab',
                )
              }>
              <Text style={[styles.stripValue, { color: t.gold }]}>₹{totalSaved}</Text>
              <Text style={[styles.stripLabel, { color: t.textMuted }]}>Total Saved</Text>
            </TouchableOpacity>

            <View style={[styles.stripDivider, { backgroundColor: t.border }]} />

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.stripItem}
              onPress={() =>
                props.navigation.navigate(
                  user_info?.role === 'customer' ? 'WalletTab' : 'ProfileTab',
                )
              }>
              <Text style={[styles.stripValue, { color: t.textWhite }]}>{couponsClaimed}</Text>
              <Text style={[styles.stripLabel, { color: t.textMuted }]}>Vouchers</Text>
            </TouchableOpacity>

            <View style={[styles.stripDivider, { backgroundColor: t.border }]} />

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.stripItem}
              onPress={() =>
                props.navigation.navigate(
                  user_info?.role === 'customer' ? 'ExploreTab' : 'ProfileTab',
                )
              }>
              <Text style={[styles.stripValue, { color: t.textWhite }]}>{followedMerchants}</Text>
              <Text style={[styles.stripLabel, { color: t.textMuted }]}>Following</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Pending Staff Invitations (if any) */}
        {(staff_invitations || []).length > 0 ? (
          <View style={[styles.inviteCard, { backgroundColor: t.surface, borderColor: t.gold }]}>
            <View style={styles.inviteHeader}>
              <Ionicons name="briefcase-outline" size={18} color={t.gold} />
              <Text style={[styles.inviteHeading, { color: t.gold }]}>
                PENDING STAFF INVITATIONS ({staff_invitations.length})
              </Text>
            </View>
            {staff_invitations.map(inv => (
              <View key={inv.id} style={[styles.inviteItem, { borderTopColor: t.border }]}>
                <Text style={[styles.inviteBiz, { color: t.textWhite }]}>{inv.business_name}</Text>
                <Text style={[styles.inviteMeta, { color: t.textSecondary }]}>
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
          </View>
        ) : null}

        {/* Quick-Access Cards */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>QUICK ACCESS</Text>
        {isMerchant ? (
          <View style={styles.quickGrid}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.quickCard, { backgroundColor: t.surface, borderColor: t.border }]}
              onPress={() => props.navigation.navigate('CampaignsTab')}>
              <View style={[styles.quickIconCircle, { backgroundColor: t.goldFaint }]}>
                <Ionicons name="pricetags-outline" size={20} color={t.gold} />
              </View>
              <Text style={[styles.quickTitle, { color: t.textWhite }]}>Campaigns</Text>
              <Text style={[styles.quickSub, { color: t.textMuted }]}>
                {dashboard?.total_issued ?? 0} issued • {dashboard?.active_campaigns ?? 0} active
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.quickCard, { backgroundColor: t.surface, borderColor: t.border }]}
              onPress={() => props.navigation.navigate('ScannerTab')}>
              <View style={[styles.quickIconCircle, { backgroundColor: t.goldFaint }]}>
                <Ionicons name="qr-code-outline" size={20} color={t.gold} />
              </View>
              <Text style={[styles.quickTitle, { color: t.textWhite }]}>Scan & Redeem</Text>
              <Text style={[styles.quickSub, { color: t.textMuted }]}>
                {dashboard?.redemption_rate ?? 0}% rate • ₹
                {Math.round(dashboard?.total_discount_given ?? 0)} given
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.quickGrid}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.quickCard, { backgroundColor: t.surface, borderColor: t.border }]}
              onPress={() =>
                props.navigation.navigate(
                  user_info?.role === 'customer' ? 'ExploreTab' : 'NotificationsScreen',
                )
              }>
              <View style={[styles.quickIconCircle, { backgroundColor: t.goldFaint }]}>
                <Ionicons name="bookmark-outline" size={20} color={t.gold} />
              </View>
              <Text style={[styles.quickTitle, { color: t.textWhite }]}>Saved Items</Text>
              <Text style={[styles.quickSub, { color: t.textMuted }]}>
                {favoriteOffers} saved deals • {followedMerchants} stores
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.quickCard, { backgroundColor: t.surface, borderColor: t.border }]}
              onPress={() =>
                props.navigation.navigate(
                  user_info?.role === 'customer' ? 'WalletTab' : 'NotificationsScreen',
                )
              }>
              <View style={[styles.quickIconCircle, { backgroundColor: t.goldFaint }]}>
                <Ionicons name="time-outline" size={20} color={t.gold} />
              </View>
              <Text style={[styles.quickTitle, { color: t.textWhite }]}>Recent Activity</Text>
              <Text style={[styles.quickSub, { color: t.textMuted }]}>
                {couponsRedeemed} redeemed • {reviewsWritten} reviews
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Categorized Settings: Account */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>ACCOUNT</Text>
        <View style={[styles.groupCard, { backgroundColor: t.surface, borderColor: t.border }]}>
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
            isLast: user_info?.role === 'admin',
          })}
          {user_info?.role === 'customer'
            ? renderSettingRow({
                icon: 'storefront-outline',
                label: 'Register Your Business',
                subtitle: 'Become a Localji merchant partner',
                onPress: () => props.navigation.navigate('MerchantRegisterScreen'),
                isLast: true,
              })
            : user_info?.role === 'merchant'
            ? renderSettingRow({
                icon: 'storefront-outline',
                label: 'Business Profile & Staff',
                subtitle: 'Manage photos, hours, details & team',
                onPress: () => props.navigation.navigate('MerchantSettingsScreen'),
                isLast: true,
              })
            : null}
        </View>

        {/* Categorized Settings: Preferences */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>PREFERENCES</Text>
        <View style={[styles.groupCard, { backgroundColor: t.surface, borderColor: t.border }]}>
          {renderSettingRow({
            icon: theme_mode === 'light' ? 'sunny-outline' : 'moon-outline',
            label: 'Light Mode',
            subtitle: theme_mode === 'light' ? 'Warm daylight theme active' : 'Dark luxury theme active',
            rightElement: (
              <Switch
                value={theme_mode === 'light'}
                onValueChange={val => ToggleThemeMode(val ? 'light' : 'dark')}
                trackColor={{ false: '#4B4E5C', true: t.gold }}
                thumbColor="#FFFFFF"
              />
            ),
          })}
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
              })
            : null}
          {renderSettingRow({
            icon: 'notifications-outline',
            label: 'Notifications',
            subtitle: 'Offers, redemptions & account alerts',
            onPress: () => props.navigation.navigate('NotificationsScreen'),
            isLast: true,
          })}
        </View>

        {/* Categorized Settings: Support */}
        <Text style={[styles.sectionTitle, { color: t.textMuted }]}>SUPPORT</Text>
        <View style={[styles.groupCard, { backgroundColor: t.surface, borderColor: t.border }]}>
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
        </View>

        {/* Log Out */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.logoutCard, { backgroundColor: t.surface, borderColor: t.border }]}
          onPress={() => setLogoutModal(true)}>
          <Ionicons name="log-out-outline" size={20} color={t.danger} />
          <Text style={[styles.logoutText, { color: t.danger }]}>Log Out</Text>
        </TouchableOpacity>

        <Text style={[styles.versionText, { color: t.textMuted }]}>
          Localji • Version 1.0.0
        </Text>
      </ScrollView>

      {/* Support Modal */}
      <Modal visible={supportModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>Localji Help & Support</Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
              Need help redeeming a voucher or managing your account? Show your active QR code from the Wallet tab at checkout. For support, contact support@localji.in.
            </Text>
            <CustomButton title="Got It" onPress={() => setSupportModal(false)} />
          </View>
        </View>
      </Modal>

      {/* Logout Modal */}
      <Modal visible={logoutModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>Log Out</Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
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
          </View>
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal visible={deleteModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.danger }]}>Permanently Delete Account?</Text>
            <Text style={[styles.modalSub, { color: t.textSecondary }]}>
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
          </View>
        </View>
      </Modal>
    </LinearGradient>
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
    borderBottomWidth: 1,
  },
  navLeft: { flex: 1 },
  navEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  navTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 1,
    letterSpacing: -0.3,
  },
  navActions: { flexDirection: 'row', gap: 10 },
  navIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: { padding: 16, paddingBottom: 40 },
  summaryCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImg: {
    width: 68,
    height: 68,
    borderRadius: 20,
    borderWidth: 2,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '900',
  },
  identityBlock: { flex: 1 },
  name: { fontSize: 19, fontWeight: '800', letterSpacing: -0.2 },
  handle: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  email: { fontSize: 12, marginTop: 2 },
  bioText: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  summaryMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    maxWidth: '65%',
  },
  metaPillText: { fontSize: 12, fontWeight: '600' },
  rolePillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 11,
    borderRadius: 12,
  },
  editProfileBtnText: { fontSize: 14, fontWeight: '800' },
  stripCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    marginBottom: 18,
  },
  stripItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  stripValue: { fontSize: 18, fontWeight: '900' },
  stripLabel: { fontSize: 11, fontWeight: '600', marginTop: 3 },
  stripDivider: { width: 1, height: 32 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 8,
    marginLeft: 4,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  quickCard: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  quickIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickTitle: { fontSize: 15, fontWeight: '800' },
  quickSub: { fontSize: 12, marginTop: 3, lineHeight: 16 },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 18,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  settingIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingTextWrap: { flex: 1 },
  settingLabel: { fontSize: 15, fontWeight: '700' },
  settingSub: { fontSize: 12, marginTop: 1 },
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    marginTop: 2,
  },
  logoutText: { fontSize: 15, fontWeight: '800' },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    marginTop: 16,
  },
  inviteCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  inviteHeading: { fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  inviteItem: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  inviteBiz: { fontSize: 16, fontWeight: '800' },
  inviteMeta: { fontSize: 12, marginTop: 3 },
  inviteActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  inviteBtn: { flex: 1 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  modalSub: { fontSize: 14, marginBottom: 18, lineHeight: 20 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
