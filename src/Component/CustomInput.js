import React, { useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import { useKeyboardAware } from './KeyboardAwareContainer';
import colors from '../Utils/colors';

const CustomInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  secureTextEntry = false,
  keyboardType = 'default',
  multiline = false,
  numberOfLines = 1,
  editable = true,
  maxLength,
  autoCapitalize = 'sentences',
  style,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [hidePassword, setHidePassword] = useState(secureTextEntry);
  const wrapperRef = useRef(null);
  const keyboardAware = useKeyboardAware();
  const { theme } = useBasicContext();
  const t = theme || colors;

  return (
    <View ref={wrapperRef} collapsable={false} style={[styles.wrapper, style]}>
      {label ? <Text style={[styles.label, { color: t.gold }]}>{label}</Text> : null}
      <View
        style={[
          styles.inputBox,
          { backgroundColor: '#FFF9F4', borderColor: 'rgba(255, 130, 40, 0.22)' },
          multiline && styles.multilineBox,
          isFocused && { borderColor: '#FF6200', borderWidth: 1.5, backgroundColor: '#FFFFFF' },
          !editable && styles.disabledBox,
        ]}>
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={isFocused ? t.gold : t.textMuted}
            style={styles.leftIcon}
          />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#8C7F75"
          secureTextEntry={hidePassword}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          onFocus={() => {
            setIsFocused(true);
            keyboardAware?.registerFocusedInput?.(wrapperRef.current);
          }}
          onBlur={() => setIsFocused(false)}
          style={[styles.input, { color: '#1A1512' }, multiline && styles.multilineInput]}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHidePassword(prev => !prev)}>
            <Ionicons
              name={hidePassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={t.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

export default CustomInput;

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9F4',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
    paddingHorizontal: 14,
    minHeight: 50,
  },
  multilineBox: {
    alignItems: 'flex-start',
    paddingVertical: 10,
    minHeight: 96,
  },
  focusedBox: {
    borderColor: colors.gold,
    borderWidth: 1.5,
  },
  disabledBox: {
    opacity: 0.65,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: colors.white,
    fontSize: 15,
    paddingVertical: 8,
  },
  multilineInput: {
    textAlignVertical: 'top',
  },
});
