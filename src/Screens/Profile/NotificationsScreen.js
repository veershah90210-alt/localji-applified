import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import NotificationCard from '../../Component/NotificationCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const NotificationsScreen = props => {
  const {
    FetchNotifications,
    MarkNotificationRead,
    notifications_array,
    notifications_loading,
    theme,
  } = useBasicContext();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      FetchNotifications(props);
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await FetchNotifications(props);
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title="Notifications"
        subtitle="UPDATES & ALERTS"
        onBack={() => props.navigation.goBack()}
      />

      {notifications_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={notifications_array}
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
              icon="notifications-off-outline"
              title="No Notifications"
              subtitle="Deal alerts and redemption updates will appear here."
            />
          }
          renderItem={({ item }) => (
            <NotificationCard
              item={item}
              onPress={n => MarkNotificationRead(n.id, props)}
            />
          )}
        />
      )}
    </LinearGradient>
  );
};

export default NotificationsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 40, flexGrow: 1 },
});
