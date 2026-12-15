import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { fonts } from '../Utils/typography';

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
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: t.surface }]}>
      <View style={styles.row}>
        {onBack ? (
          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.iconBtn, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
            onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color="#1C1C1C" />
          </TouchableOpacity>
        ) : (
          <Image
            source={require('../assets/images/logo.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
        )}

        <View style={styles.titleBlock}>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: t.gold }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          <Text style={[styles.title, { color: t.textWhite }]} numberOfLines={1} ellipsizeMode="tail">
            {title}
          </Text>
        </View>

        {rightIcon ? (
          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.iconBtn, { backgroundColor: t.surfaceLight, borderColor: t.border }]}
            onPress={onRightPress}>
            <Ionicons name={rightIcon} size={20} color="#1C1C1C" />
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
      <View style={[styles.divider, { backgroundColor: '#E9E9EB' }]} />
    </View>
  );
};

export default CustomHeader;

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderBtn: {
    width: 38,
    height: 38,
  },
  headerLogo: {
    width: 40,
    height: 30,
  },
  titleBlock: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  subtitle: {
    fontFamily: fonts.heading,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontWeight: '800',
    marginBottom: 1,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  divider: {
    height: 1,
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
