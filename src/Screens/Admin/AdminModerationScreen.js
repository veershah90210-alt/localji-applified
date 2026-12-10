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
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const ReportCard = ({ item, onAction, t }) => (
  <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
    <View style={styles.topRow}>
      <Text style={[styles.reason, { color: t.textWhite }]}>{item?.reason}</Text>
      <Text style={[styles.status, { color: t.gold }]}>{(item?.status || 'open').toUpperCase()}</Text>
    </View>
    <Text style={[styles.meta, { color: t.textSecondary }]}>
      Offer: {item?.offer_title || '-'} • Business: {item?.business_name || '-'}
    </Text>
    <Text style={[styles.meta, { color: t.textSecondary }]}>
      Reported by: {item?.reporter_name}
    </Text>
    {item?.details ? (
      <Text style={[styles.details, { color: t.textMuted }]}>{item.details}</Text>
    ) : null}

    {item?.status === 'open' ? (
      <View style={styles.btnRow}>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: t.dangerDark }]}
          onPress={() => onAction(item, 'remove_offer')}>
          <Text style={[styles.btnText, { color: t.white }]}>Remove Offer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: t.info }]}
          onPress={() => onAction(item, 'dismiss')}>
          <Text style={[styles.btnText, { color: t.white }]}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    ) : null}
  </View>
);

const AdminModerationScreen = props => {
  const { FetchAdminReports, ModerateOffer, reports_array, reports_loading } =
    useAdminContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchAdminReports(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchAdminReports(props);
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="Moderation" subtitle="REPORTS & COMPLAINTS" />

      {reports_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={reports_array}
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
              icon="shield-checkmark-outline"
              title="No Reports"
              subtitle="All reported offers and complaints have been reviewed."
            />
          }
          renderItem={({ item }) => (
            <ReportCard
              item={item}
              t={t}
              onAction={(report, action) => {
                if (action === 'remove_offer') {
                  Alert.alert(
                    'Remove Offer',
                    'Are you sure you want to permanently remove this offer and its active campaigns?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Remove',
                        style: 'destructive',
                        onPress: () =>
                          ModerateOffer(
                            { report_id: report.id, offer_id: report.offer_id, action },
                            props,
                          ),
                      },
                    ],
                  );
                } else {
                  ModerateOffer(
                    { report_id: report.id, offer_id: report.offer_id, action },
                    props,
                  );
                }
              }}
            />
          )}
        />
      )}
    </LinearGradient>
  );
};

export default AdminModerationScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  reason: { color: colors.white, fontSize: 15, fontWeight: '800', flex: 1 },
  status: { color: colors.gold, fontSize: 11, fontWeight: '800' },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  details: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  btnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
});
