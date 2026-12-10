import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Alert,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAdminContext } from '../../context/admin_context';
import CustomHeader from '../../Component/CustomHeader';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const AdminMerchantCard = ({ item, onStatusChange }) => {
  const status = item?.status || 'pending';
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.name}>{item?.business_name}</Text>
        <Text style={styles.status}>{status.toUpperCase()}</Text>
      </View>
      <Text style={styles.meta}>
        {item?.category_name || 'Business'} • {item?.city}
      </Text>
      <Text style={styles.meta}>
        Owner: {item?.owner_name} ({item?.contact_number})
      </Text>
      {item?.verification_info ? (
        <Text style={styles.verif}>Verification: {item.verification_info}</Text>
      ) : null}

      <View style={styles.btnRow}>
        {status !== 'approved' ? (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.success }]}
            onPress={() => onStatusChange(item.id, 'approved')}>
            <Text style={styles.btnText}>Approve</Text>
          </TouchableOpacity>
        ) : null}
        {status === 'pending' ? (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.dangerDark }]}
            onPress={() => onStatusChange(item.id, 'rejected')}>
            <Text style={styles.btnText}>Reject</Text>
          </TouchableOpacity>
        ) : null}
        {status === 'approved' ? (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.warning }]}
            onPress={() => onStatusChange(item.id, 'suspended')}>
            <Text style={styles.btnText}>Suspend</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const AdminMerchantsScreen = props => {
  const {
    FetchAdminMerchants,
    UpdateMerchantStatus,
    merchants_array,
    merchants_loading,
  } = useAdminContext();
  const [filter, setFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);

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

  return (
    <LinearGradient colors={colors.gradient} style={styles.container}>
      <StatusBar backgroundColor={colors.themecolor} barStyle="light-content" />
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
            style={[styles.pill, filter === f.key && styles.pillActive]}
            onPress={() => setFilter(f.key)}>
            <Text style={[styles.pillText, filter === f.key && styles.pillTextActive]}>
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
              colors={[colors.gold]}
              tintColor={colors.gold}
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
              onStatusChange={(id, status) => {
                if (status === 'rejected' || status === 'suspended') {
                  Alert.alert(
                    `${status === 'rejected' ? 'Reject' : 'Suspend'} Merchant`,
                    `Are you sure you want to ${status === 'rejected' ? 'reject' : 'suspend'} ${item.business_name}?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Confirm',
                        style: 'destructive',
                        onPress: () => UpdateMerchantStatus(id, status, '', props),
                      },
                    ],
                  );
                } else {
                  UpdateMerchantStatus(id, status, '', props);
                }
              }}
            />
          )}
        />
      )}
    </LinearGradient>
  );
};

export default AdminMerchantsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 12 },
  pill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  pillActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  pillText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  pillTextActive: { color: colors.themecolor },
  listContent: { paddingBottom: 100, flexGrow: 1 },
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  name: { color: colors.white, fontSize: 16, fontWeight: '800', flex: 1 },
  status: { color: colors.gold, fontSize: 11, fontWeight: '800' },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  verif: { color: colors.gold, fontSize: 12, marginTop: 6 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  btnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
});
