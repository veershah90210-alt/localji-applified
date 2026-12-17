import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StatusBar, StyleSheet } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerSelectionHaptic } from '../../Utils/haptics';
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
  const insets = useSafeAreaInsets();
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

  const unreadCount = (notifications_array || []).filter(n => !n.is_read).length;

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Notifications"
        subtitle="UPDATES & ALERTS"
        onBack={() => props.navigation.goBack()}
        rightIcon={unreadCount > 0 ? 'checkmark-done-outline' : undefined}
        onRightPress={
          unreadCount > 0
            ? () => {
                triggerSelectionHaptic();
                MarkNotificationRead(null, props);
              }
            : undefined
        }
      />

      {notifications_loading && !refreshing ? (
        <Loader />
      ) : (
        <FlatList
          data={notifications_array}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={[styles.listContent, { paddingBottom: 32 + insets.bottom }]}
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
              onPress={n => {
                triggerSelectionHaptic();
                MarkNotificationRead(n.id, props);
              }}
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
