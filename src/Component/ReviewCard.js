import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import colors from '../Utils/colors';
import { formatDate } from '../Utils/validation';

const ReviewCard = ({ item }) => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.author}>{item?.user_name || 'Customer'}</Text>
        <View style={styles.stars}>
          <Ionicons name="star" size={14} color={colors.gold} />
          <Text style={styles.rating}>{item?.rating}/5</Text>
        </View>
      </View>
      {item?.comment ? <Text style={styles.comment}>{item.comment}</Text> : null}
      <Text style={styles.date}>{formatDate(item?.created_at)}</Text>
    </View>
  );
};

export default ReviewCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  author: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  comment: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  date: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
});
