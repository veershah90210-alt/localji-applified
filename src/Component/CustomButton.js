import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';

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
    ? [styles.outlineBtn, { borderColor: t.gold }]
    : isDanger
    ? { backgroundColor: t.dangerDark }
    : isSuccess
    ? { backgroundColor: t.success }
    : { backgroundColor: t.gold };

  return (
    <TouchableOpacity
      style={[styles.button, bgStyle, (disabled || loading) && styles.disabledBtn, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}>
      {loading ? (
        <ActivityIndicator size="small" color={isOutline ? t.gold : '#FFFFFF'} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={isOutline ? t.gold : '#FFFFFF'}
              style={styles.icon}
            />
          ) : null}
          <Text
            style={[
              styles.text,
              isOutline && { color: t.gold },
              textStyle,
            ]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default CustomButton;

const styles = StyleSheet.create({
  button: {
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    backgroundColor: colors.gold,
  },
  outlineBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  dangerBtn: {
    backgroundColor: colors.dangerDark,
  },
  successBtn: {
    backgroundColor: colors.success,
  },
  disabledBtn: {
    opacity: 0.55,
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
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  outlineText: {
    color: colors.gold,
  },
});
