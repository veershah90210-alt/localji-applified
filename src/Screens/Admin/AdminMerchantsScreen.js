import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  Linking,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAdminContext } from '../../context/admin_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';
import { formatDate } from '../../Utils/validation';

const parseImages = item => {
  if (!item) return [];
  try {
    const parsed = JSON.parse(item.images_json || '[]');
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch (_e) {
    return [];
  }
};

const AdminMerchantCard = ({ item, onPress, onStatusChange, t }) => {
  const status = item?.status || 'pending';
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.name, { color: t.textWhite, flex: 1 }]} numberOfLines={1}>
          {item?.business_name}
        </Text>
        <Text style={[styles.status, { color: t.gold }]}>{status.toUpperCase()}</Text>
      </View>
      <Text style={[styles.meta, { color: t.textSecondary }]}>
        {item?.category_name || 'Business'} • {item?.city}
      </Text>
      <Text style={[styles.meta, { color: t.textSecondary }]}>
        Owner: {item?.owner_name} ({item?.contact_number})
      </Text>
      {item?.verification_info ? (
        <Text style={[styles.verif, { color: t.textMuted }]}>
          Verification: {item.verification_info}
        </Text>
      ) : null}

      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.btn, styles.detailsBtn, { borderColor: t.border, backgroundColor: t.background }]}
          onPress={onPress}>
          <Ionicons name="eye-outline" size={14} color={t.textWhite} />
          <Text style={[styles.btnText, { color: t.textWhite }]}>View Details</Text>
        </TouchableOpacity>
        {status !== 'approved' ? (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: t.success }]}
            onPress={() => onStatusChange(item.id, 'approved')}>
            <Text style={[styles.btnText, { color: t.white }]}>Approve</Text>
          </TouchableOpacity>
        ) : null}
        {status === 'pending' ? (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: t.dangerDark }]}
            onPress={() => onStatusChange(item.id, 'rejected')}>
            <Text style={[styles.btnText, { color: t.white }]}>Reject</Text>
          </TouchableOpacity>
        ) : null}
        {status === 'approved' ? (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: t.warning }]}
            onPress={() => onStatusChange(item.id, 'suspended')}>
            <Text style={[styles.btnText, { color: t.white }]}>Suspend</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
};

const DetailRow = ({ icon, label, value, t, onPress }) => {
  if (!value) return null;
  const Wrap = onPress ? TouchableOpacity : View;
  return (
    <Wrap
      activeOpacity={0.75}
      onPress={onPress}
      style={[styles.detailRow, { borderBottomColor: t.border }]}>
      <Ionicons name={icon} size={17} color={t.gold} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.detailLabel, { color: t.textMuted }]}>{label}</Text>
        <Text style={[styles.detailVal, { color: onPress ? t.gold : t.textWhite }]}>
          {value}
        </Text>
      </View>
      {onPress ? <Ionicons name="open-outline" size={16} color={t.gold} /> : null}
    </Wrap>
  );
};

const AdminMerchantsScreen = props => {
  const {
    FetchAdminMerchants,
    UpdateMerchantStatus,
    merchants_array,
    merchants_loading,
  } = useAdminContext();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const [filter, setFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMerchant, setSelectedMerchant] = useState(null);

  useFocusEffect(
    useCallback(() => {
      FetchAdminMerchants(filter, props);
    }, [filter]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchAdminMerchants(filter, props);
    setRefreshing(false);
  };

  const handleStatusChange = (item, status) => {
    if (status === 'rejected' || status === 'suspended') {
      Alert.alert(
        `${status === 'rejected' ? 'Reject' : 'Suspend'} Merchant`,
        `Are you sure you want to ${status === 'rejected' ? 'reject' : 'suspend'} ${item.business_name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            style: 'destructive',
            onPress: async () => {
              await UpdateMerchantStatus(item.id, status, '', props);
              setSelectedMerchant(null);
            },
          },
        ],
      );
    } else {
      UpdateMerchantStatus(item.id, status, '', props);
      setSelectedMerchant(null);
    }
  };

  const selectedImages = parseImages(selectedMerchant);
  const selectedStatus = selectedMerchant?.status || 'pending';

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="Merchants" subtitle="APPROVAL & VERIFICATION" />

      <View style={styles.filterRow}>
        {[
          { key: '', label: 'All' },
          { key: 'pending', label: 'Pending' },
          { key: 'approved', label: 'Approved' },
          { key: 'suspended', label: 'Suspended' },
        ].map(f => (
          <TouchableOpacity
            key={f.key || 'all'}
            style={[
              styles.pill,
              { backgroundColor: t.surface, borderColor: t.border },
              filter === f.key && { backgroundColor: t.gold, borderColor: t.gold },
            ]}
            onPress={() => setFilter(f.key)}>
            <Text
              style={[
                styles.pillText,
                { color: t.textSecondary },
                filter === f.key && { color: t.white, fontWeight: '800' },
              ]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {merchants_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={merchants_array}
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
          ListEmptyComponent={
            <EmptyState
              icon="storefront-outline"
              title="No Merchants Found"
              subtitle="No merchant applications match this filter."
            />
          }
          renderItem={({ item }) => (
            <AdminMerchantCard
              item={item}
              t={t}
              onPress={() => setSelectedMerchant(item)}
              onStatusChange={(_id, status) => handleStatusChange(item, status)}
            />
          )}
        />
      )}

      {/* Full Merchant Details Modal */}
      <Modal
        visible={Boolean(selectedMerchant)}
        animationType="slide"
        onRequestClose={() => setSelectedMerchant(null)}>
        <View
          style={[
            styles.modalRoot,
            { backgroundColor: t.background, paddingTop: Math.max(insets.top, 12) },
          ]}>
          <View style={[styles.modalHeader, { backgroundColor: t.surface, borderBottomColor: t.border }]}>
            <TouchableOpacity onPress={() => setSelectedMerchant(null)} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={t.textWhite} />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalTitle, { color: t.textWhite }]} numberOfLines={1}>
                {selectedMerchant?.business_name || 'Merchant Details'}
              </Text>
              <Text style={[styles.modalSub, { color: t.gold }]}>
                {selectedStatus.toUpperCase()} • {selectedMerchant?.category_name || 'Business'}
              </Text>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.modalScroll,
              { paddingBottom: Math.max(insets.bottom + 24, 36) },
            ]}>
            {selectedImages.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.modalGallery}>
                {selectedImages.map((uri, idx) => (
                  <Image
                    key={`${uri}-${idx}`}
                    source={{ uri }}
                    style={styles.modalImg}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
            ) : (
              <View style={[styles.noPhotosBox, { backgroundColor: t.surface, borderColor: t.border }]}>
                <Ionicons name="images-outline" size={20} color={t.textMuted} />
                <Text style={{ color: t.textMuted, fontSize: 12 }}>No store photos uploaded</Text>
              </View>
            )}

            <View style={[styles.detailsCard, { backgroundColor: t.surface, borderColor: t.border }]}>
              <DetailRow icon="person-outline" label="Owner" value={selectedMerchant?.owner_name} t={t} />
              <DetailRow icon="call-outline" label="Contact Number" value={selectedMerchant?.contact_number} t={t} />
              <DetailRow icon="mail-outline" label="Business Email" value={selectedMerchant?.email} t={t} />
              <DetailRow
                icon="globe-outline"
                label="Website"
                value={selectedMerchant?.website}
                t={t}
                onPress={
                  selectedMerchant?.website
                    ? () => {
                        const url = /^https?:\/\//i.test(selectedMerchant.website)
                          ? selectedMerchant.website
                          : `https://${selectedMerchant.website}`;
                        Linking.openURL(url).catch(() => {});
                      }
                    : undefined
                }
              />
              <DetailRow
                icon="location-outline"
                label="Address & City"
                value={[selectedMerchant?.address, selectedMerchant?.landmark, selectedMerchant?.city]
                  .filter(Boolean)
                  .join(', ')}
                t={t}
              />
              <DetailRow
                icon="navigate-outline"
                label="Map Coordinates"
                value={
                  selectedMerchant?.latitude != null && selectedMerchant?.longitude != null
                    ? `${Number(selectedMerchant.latitude).toFixed(5)}, ${Number(selectedMerchant.longitude).toFixed(5)} (${selectedMerchant.address_source || 'pin'})`
                    : ''
                }
                t={t}
                onPress={
                  selectedMerchant?.latitude != null && selectedMerchant?.longitude != null
                    ? () =>
                        Linking.openURL(
                          `https://www.google.com/maps/search/?api=1&query=${selectedMerchant.latitude},${selectedMerchant.longitude}`,
                        ).catch(() => {})
                    : undefined
                }
              />
              <DetailRow
                icon="document-text-outline"
                label="Verification Info (GSTIN / License)"
                value={selectedMerchant?.verification_info}
                t={t}
              />
              <DetailRow
                icon="information-circle-outline"
                label="Description"
                value={selectedMerchant?.description}
                t={t}
              />
              <DetailRow
                icon="time-outline"
                label="Opening Hours"
                value={selectedMerchant?.opening_hours}
                t={t}
              />
              <DetailRow
                icon="pricetag-outline"
                label="Price Range"
                value={selectedMerchant?.price_range}
                t={t}
              />
              <DetailRow
                icon="calendar-outline"
                label="Applied On"
                value={selectedMerchant?.created_at ? formatDate(selectedMerchant.created_at) : ''}
                t={t}
              />
            </View>

            {selectedMerchant ? (
              <View style={styles.modalActions}>
                {selectedStatus !== 'approved' ? (
                  <TouchableOpacity
                    style={[styles.modalActionBtn, { backgroundColor: t.success }]}
                    onPress={() => handleStatusChange(selectedMerchant, 'approved')}>
                    <Text style={[styles.btnText, { color: t.white }]}>Approve Merchant</Text>
                  </TouchableOpacity>
                ) : null}
                {selectedStatus === 'pending' ? (
                  <TouchableOpacity
                    style={[styles.modalActionBtn, { backgroundColor: t.dangerDark }]}
                    onPress={() => handleStatusChange(selectedMerchant, 'rejected')}>
                    <Text style={[styles.btnText, { color: t.white }]}>Reject</Text>
                  </TouchableOpacity>
                ) : null}
                {selectedStatus === 'approved' ? (
                  <TouchableOpacity
                    style={[styles.modalActionBtn, { backgroundColor: t.warning }]}
                    onPress={() => handleStatusChange(selectedMerchant, 'suspended')}>
                    <Text style={[styles.btnText, { color: t.white }]}>Suspend</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default AdminMerchantsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 12 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  listContent: { padding: 16, paddingBottom: 100 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { color: colors.white, fontSize: 16, fontWeight: '800' },
  status: { color: colors.gold, fontSize: 11, fontWeight: '800' },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  verif: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12, flexWrap: 'wrap' },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailsBtn: { borderWidth: 1 },
  btnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  modalRoot: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalSub: { fontSize: 11, fontWeight: '800', marginTop: 2 },
  modalScroll: { padding: 16 },
  modalGallery: { gap: 10, marginBottom: 14 },
  modalImg: { width: 220, height: 145, borderRadius: 12 },
  noPhotosBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  detailsCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  detailVal: { fontSize: 13, marginTop: 2, lineHeight: 19 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalActionBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
});
