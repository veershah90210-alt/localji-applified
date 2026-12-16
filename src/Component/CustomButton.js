import React from 'react';
import { Text, ActivityIndicator, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import ScalePressable from './ScalePressable';
import LocaljiIcon from './LocaljiIcon';
import colors from '../Utils/colors';
import { fonts } from '../Utils/typography';

const BUTTON_ICON_MAP = {
  'log-in-outline': 'login',
  'log-out-outline': 'logout',
  'checkmark-circle-outline': 'success',
  'ticket-outline': 'coupons',
  'grid-outline': 'all',
  'shield-checkmark-outline': 'verified',
  'qr-code-outline': 'scan',
  'create-outline': 'edit',
  'share-social-outline': 'share',
  'call-outline': 'call',
  'storefront-outline': 'business',
  'person-outline': 'customer',
  'search-outline': 'search',
};

const CustomButton = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  icon,
  style,
  textStyle,
}) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const isOutline = variant === 'outline';
  const isDanger = variant === 'danger';
  const isSuccess = variant === 'success';

  const bgStyle = isOutline
    ? [styles.outlineBtn, { borderColor: t.gold, backgroundColor: t.goldFaint }]
    : isDanger
    ? { backgroundColor: t.dangerDark }
    : isSuccess
    ? { backgroundColor: t.success }
    : [styles.primaryShadow, { backgroundColor: t.gold }];

  const labelColor = isOutline
    ? t.gold
    : isDanger || isSuccess
    ? '#FFFFFF'
    : t.onGold || (t.mode === 'light' ? '#FFFFFF' : '#101114');

  return (
    <ScalePressable
      style={[styles.button, bgStyle, (disabled || loading) && styles.disabledBtn, style]}
      onPress={onPress}
      disabled={disabled || loading}
      haptic
      scaleTo={0.97}>
      {loading ? (
        <ActivityIndicator size="small" color={labelColor} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            BUTTON_ICON_MAP[icon] ? (
              <LocaljiIcon
                name={BUTTON_ICON_MAP[icon]}
                size={18}
                inkColor={labelColor}
                accentColor={labelColor}
                style={styles.icon}
              />
            ) : (
              <Ionicons
                name={icon}
                size={18}
                color={labelColor}
                style={styles.icon}
              />
            )
          ) : null}
          <Text style={[styles.text, { color: labelColor }, textStyle]}>
            {title}
          </Text>
        </View>
      )}
    </ScalePressable>
  );
};

export default CustomButton;

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    minHeight: 48,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryShadow: {
    shadowColor: '#02060C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  outlineBtn: {
    borderWidth: 1.25,
  },
  disabledBtn: {
    opacity: 0.52,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 8,
  },
  text: {
    fontFamily: fonts.heading,
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
