import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../Utils/colors';
import { formatDate } from '../Utils/validation';

const AuditLogCard = ({ item }) => {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.action}>{item?.action}</Text>
        <Text style={styles.date}>{formatDate(item?.created_at)}</Text>
      </View>
      <Text style={styles.actor}>
        Actor: {item?.actor_name || 'System'} ({item?.actor_role || 'system'})
      </Text>
      <Text style={styles.entity}>
        Target: {item?.entity_type} #{item?.entity_id || '-'}
      </Text>
    </View>
  );
};

export default AuditLogCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  action: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  date: {
    color: colors.textMuted,
    fontSize: 11,
  },
  actor: {
    color: colors.white,
    fontSize: 12,
  },
  entity: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
});
