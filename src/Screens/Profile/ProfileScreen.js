import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Modal,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import colors from '../../Utils/colors';

const ProfileScreen = props => {
  const { user_info, setLogout, DeleteAccount } = useLoginContext();
  const { theme_mode, theme, ToggleThemeMode } = useBasicContext();
  const t = theme || colors;
  const [logoutModal, setLogoutModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);

  const menuItem = (icon, label, onPress, danger = false) => (
    <TouchableOpacity style={styles.menuRow} onPress={onPress}>
      <View style={styles.menuLeft}>
        <Ionicons
          name={icon}
          size={20}
          color={danger ? t.danger : t.gold}
        />
        <Text style={[styles.menuLabel, { color: danger ? t.danger : t.textWhite }]}>
          {label}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
    </TouchableOpacity>
  );

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="Profile" subtitle="ACCOUNT & SETTINGS" />

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.profileCard, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={[styles.avatar, { backgroundColor: t.gold }]}>
            <Text style={styles.avatarText}>
              {(user_info?.name || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.name, { color: t.textWhite }]}>{user_info?.name || 'Localji User'}</Text>
          <Text style={[styles.email, { color: t.textMuted }]}>{user_info?.email}</Text>
          <View style={[styles.roleBadge, { backgroundColor: t.goldFaint, borderColor: t.gold }]}>
            <Text style={[styles.roleText, { color: t.gold }]}>
              {(user_info?.role || 'customer').toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={[styles.menuCard, { backgroundColor: t.surface, borderColor: t.border }]}>
          <View style={styles.menuRow}>
            <View style={styles.menuLeft}>
              <Ionicons
                name={theme_mode === 'light' ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color={t.gold}
              />
              <Text style={[styles.menuLabel, { color: t.textWhite }]}>
                Light Mode
              </Text>
            </View>
            <Switch
              value={theme_mode === 'light'}
              onValueChange={val => ToggleThemeMode(val ? 'light' : 'dark')}
              trackColor={{ false: '#555555', true: t.gold }}
              thumbColor="#FFFFFF"
            />
          </View>
          {menuItem('person-outline', 'Edit Profile', () =>
            props.navigation.navigate('EditProfileScreen'),
          )}
          {user_info?.role === 'customer'
            ? menuItem('heart-outline', 'Deal Interests & Categories', () =>
                props.navigation.navigate('OnboardingInterests', { fromProfile: true }),
              )
            : null}
          {menuItem('notifications-outline', 'Notifications', () =>
            props.navigation.navigate('NotificationsScreen'),
          )}
          {user_info?.role === 'customer'
            ? menuItem('storefront-outline', 'Register Your Business (Merchant)', () =>
                props.navigation.navigate('MerchantRegisterScreen'),
              )
            : null}
          {user_info?.role === 'merchant'
            ? menuItem('settings-outline', 'Business Profile & Staff', () =>
                props.navigation.navigate('MerchantSettingsScreen'),
              )
            : null}
          {menuItem('log-out-outline', 'Logout', () => setLogoutModal(true), true)}
          {menuItem('trash-outline', 'Delete Account', () => setDeleteModal(true), true)}
        </View>
      </ScrollView>

      {/* Logout Modal */}
      <Modal visible={logoutModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>Logout</Text>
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
                title="Logout"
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
        <View style={styles.modalOverlay}>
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
  scroll: { padding: 16, paddingBottom: 100 },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: colors.themecolor,
    fontSize: 30,
    fontWeight: '900',
  },
  name: { color: colors.white, fontSize: 20, fontWeight: '800' },
  email: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  roleBadge: {
    marginTop: 10,
    backgroundColor: colors.goldFaint,
    borderWidth: 1,
    borderColor: colors.gold,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  roleText: { color: colors.gold, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 165, 116, 0.15)',
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuLabel: { color: colors.white, fontSize: 15, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.white, fontSize: 18, fontWeight: '800', marginBottom: 8 },
  modalSub: { color: colors.textSecondary, fontSize: 14, marginBottom: 18 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
