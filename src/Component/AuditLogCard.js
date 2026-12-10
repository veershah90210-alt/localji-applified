import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { formatDate } from '../Utils/validation';

const AuditLogCard = ({ item }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.topRow}>
        <Text style={[styles.action, { color: t.gold }]}>{item?.action}</Text>
        <Text style={[styles.date, { color: t.textMuted }]}>{formatDate(item?.created_at)}</Text>
      </View>
      <Text style={[styles.actor, { color: t.textWhite }]}>
        Actor: {item?.actor_name || 'System'} ({item?.actor_role || 'system'})
      </Text>
      <Text style={[styles.entity, { color: t.textSecondary }]}>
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
    borderRadius: 10,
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
