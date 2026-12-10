import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import CustomButton from './CustomButton';

const EmptyState = ({
  icon = 'sparkles-outline',
  title = 'Nothing Here Yet',
  subtitle = 'Check back soon for new updates.',
  actionTitle,
  onAction,
}) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={64} color={t.gold} />
      <Text style={[styles.title, { color: t.textWhite }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: t.textMuted }]}>{subtitle}</Text>
      {actionTitle && onAction ? (
        <CustomButton
          title={actionTitle}
          onPress={onAction}
          variant="outline"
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
  title: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
    marginTop: 14,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  btn: {
    marginTop: 18,
  },
});
