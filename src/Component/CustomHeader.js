import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';

const CustomHeader = ({
  title,
  subtitle,
  onBack,
  rightIcon,
  onRightPress,
  rightBadgeCount = 0,
}) => {
  const { theme } = useBasicContext();
  const t = theme || colors;

  return (
    <View style={styles.header}>
      <View style={styles.row}>
        {onBack ? (
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: t.surface, borderColor: t.border }]}
            onPress={onBack}>
            <Ionicons name="arrow-back" size={22} color={t.gold} />
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholderBtn} />
        )}

        <View style={styles.titleBlock}>
          {subtitle ? <Text style={[styles.subtitle, { color: t.gold }]}>{subtitle}</Text> : null}
          <Text style={[styles.title, { color: t.textWhite }]} numberOfLines={1}>
            {title}
          </Text>
        </View>

        {rightIcon ? (
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: t.surface, borderColor: t.border }]}
            onPress={onRightPress}>
            <Ionicons name={rightIcon} size={22} color={t.gold} />
            {rightBadgeCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {rightBadgeCount > 9 ? '9+' : rightBadgeCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : (
          <View style={styles.placeholderBtn} />
        )}
      </View>
      <View style={styles.divider} />
    </View>
  );
};

export default CustomHeader;

const styles = StyleSheet.create({
  header: {
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderBtn: {
    width: 40,
    height: 40,
  },
  titleBlock: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  subtitle: {
    color: colors.gold,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  title: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  divider: {
    width: 56,
    height: 3,
    backgroundColor: colors.gold,
    alignSelf: 'center',
    marginTop: 10,
    borderRadius: 10,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.dangerDark,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
});
