import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { fonts } from '../Utils/typography';
import CustomButton from './CustomButton';
import LocaljiIcon from './LocaljiIcon';

const ICON_MAP = {
  'pricetag-outline': 'offers',
  'wallet-outline': 'wallet',
  'location-outline': 'location',
  'search-outline': 'search',
  'storefront-outline': 'shop',
  'globe-outline': 'deals',
  'trending-up-outline': 'savings',
  'notifications-outline': 'notifications',
  'heart-outline': 'save',
};

const EmptyState = ({
  icon = 'pricetag-outline',
  title = 'Nothing here yet',
  subtitle = 'Check back soon for new local offers.',
  actionTitle,
  onAction,
}) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const mappedIcon = ICON_MAP[icon];
  return (
    <View style={styles.container}>
      <View style={[styles.iconWrap, { backgroundColor: t.goldFaint }]}>
        {mappedIcon ? (
          <LocaljiIcon name={mappedIcon} size={34} />
        ) : (
          <Ionicons name={icon} size={34} color={t.gold} />
        )}
      </View>
      <Text style={[styles.title, { color: t.textWhite }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: t.textMuted }]}>{subtitle}</Text>
      {actionTitle && onAction ? (
        <CustomButton
          title={actionTitle}
          onPress={onAction}
          variant="primary"
          style={styles.btn}
        />
      ) : null}
    </View>
  );
};

export default EmptyState;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.display,
    color: colors.textWhite,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.body,
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  btn: {
    marginTop: 20,
    minWidth: 180,
  },
});
