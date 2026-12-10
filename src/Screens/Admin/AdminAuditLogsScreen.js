import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAdminContext } from '../../context/admin_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import AuditLogCard from '../../Component/AuditLogCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const AdminAuditLogsScreen = props => {
  const { FetchAuditLogs, audit_logs_array, audit_logs_loading } = useAdminContext();
  const { theme } = useBasicContext();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchAuditLogs(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchAuditLogs(props);
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Audit Logs"
        subtitle="SECURITY & COMPLIANCE"
        onBack={() => props.navigation.goBack()}
      />

      {audit_logs_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={audit_logs_array}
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
              icon="document-text-outline"
              title="No Audit Logs"
              subtitle="Security events will be logged here."
            />
          }
          renderItem={({ item }) => <AuditLogCard item={item} />}
        />
      )}
    </LinearGradient>
  );
};

export default AdminAuditLogsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 40, flexGrow: 1 },
});
