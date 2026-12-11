import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { formatDate } from '../Utils/validation';

const ReviewCard = ({ item, currentUserId, onEdit, onDelete }) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const ratingVal = Math.min(5, Math.max(0, Number(item?.rating) || 0));
  const isOwner =
    currentUserId !== undefined &&
    currentUserId !== null &&
    Number(item?.user_id) === Number(currentUserId);
  const authorName = item?.user_name || 'Customer';

  return (
    <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={styles.header}>
        <View style={styles.authorRow}>
          <View style={[styles.avatar, { backgroundColor: t.goldFaint }]}>
            <Text style={[styles.avatarText, { color: t.gold }]}>
              {authorName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.authorMeta}>
            <Text style={[styles.author, { color: t.textWhite }]} numberOfLines={1}>
              {authorName}
              {isOwner ? ' (You)' : ''}
            </Text>
            <Text style={[styles.date, { color: t.textMuted }]}>
              {formatDate(item?.created_at)}
            </Text>
          </View>
        </View>

        <View style={styles.rightCluster}>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map(num => (
              <Ionicons
                key={num}
                name={num <= ratingVal ? 'star' : 'star-outline'}
                size={13}
                color={t.gold}
              />
            ))}
          </View>
          {isOwner && (onEdit || onDelete) ? (
            <View style={styles.ownerActions}>
              {onEdit ? (
                <TouchableOpacity
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  style={[styles.actionIconBtn, { backgroundColor: t.goldFaint }]}
                  onPress={() => onEdit(item)}>
                  <Ionicons name="create-outline" size={16} color={t.gold} />
                </TouchableOpacity>
              ) : null}
              {onDelete ? (
                <TouchableOpacity
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  style={[styles.actionIconBtn, { backgroundColor: 'rgba(220, 38, 38, 0.10)' }]}
                  onPress={() => onDelete(item)}>
                  <Ionicons name="trash-outline" size={16} color={t.danger} />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      {item?.comment ? (
        <Text style={[styles.comment, { color: t.textSecondary }]}>{item.comment}</Text>
      ) : null}
    </View>
  );
};

export default ReviewCard;

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  authorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '800' },
  authorMeta: { flex: 1 },
  author: {
    fontSize: 14,
    fontWeight: '700',
  },
  date: {
    fontSize: 11,
    marginTop: 1,
  },
  rightCluster: {
    alignItems: 'flex-end',
    gap: 6,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ownerActions: {
    flexDirection: 'row',
    gap: 6,
  },
  actionIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  comment: {
    fontSize: 13,
    marginTop: 10,
    lineHeight: 19,
  },
});
