import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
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
  const isOutline = variant === 'outline';
  const isDanger = variant === 'danger';
  const isSuccess = variant === 'success';

  const bgStyle = isOutline
    ? styles.outlineBtn
    : isDanger
    ? styles.dangerBtn
    : isSuccess
    ? styles.successBtn
    : styles.primaryBtn;

  return (
    <TouchableOpacity
      style={[styles.button, bgStyle, (disabled || loading) && styles.disabledBtn, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}>
      {loading ? (
        <ActivityIndicator size="small" color={isOutline ? colors.gold : colors.white} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={isOutline ? colors.gold : colors.white}
              style={styles.icon}
            />
          ) : null}
          <Text
            style={[
              styles.text,
              isOutline && styles.outlineText,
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
    borderRadius: 25,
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
