import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { formatDate } from '../Utils/validation';

const NotificationCard = ({ item, onPress }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const unread = !item?.is_read;
  return (
    <TouchableOpacity
      style={[
        styles.card,
        { backgroundColor: t.surface, borderColor: t.border },
      ]}
      onPress={() => onPress && onPress(item)}
      activeOpacity={0.85}>
      <View style={styles.row}>
        <Ionicons
          name={unread ? 'notifications' : 'notifications-outline'}
          size={22}
          color={unread ? t.gold : t.textMuted}
          style={styles.icon}
        />
        <View style={styles.content}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[styles.title, { color: t.textWhite, flex: 1 }]}>{item?.title}</Text>
            {unread ? (
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.gold }} />
            ) : null}
          </View>
          <Text style={[styles.body, { color: t.textSecondary }]}>{item?.body}</Text>
          <Text style={[styles.date, { color: t.textMuted }]}>{formatDate(item?.created_at)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default NotificationCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  unreadCard: {
    borderColor: colors.gold,
    backgroundColor: '#332d25',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginRight: 12,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  title: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 3,
    lineHeight: 18,
  },
  date: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
});
