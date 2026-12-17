import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Share, Linking, StatusBar, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import colors from '../../Utils/colors';
import { formatDate } from '../../Utils/validation';

const BrandOfferDetailsScreen = props => {
  const brandOffer = props?.route?.params?.brandOffer || props?.route?.params?.offer || {};
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;

  const handleOpenOfficial = () => {
    triggerSelectionHaptic();
    if (!brandOffer?.redemption_url) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Unavailable',
        textBody: 'Official link is unavailable.',
      });
      return;
    }
    Linking.openURL(brandOffer.redemption_url).catch(() => {
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: 'Unable to open external link.',
      });
    });
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title={brandOffer.brand_name || 'Brand Offer'}
        subtitle="EXTERNAL BRAND PROMOTION"
        onBack={() => props.navigation.goBack()}
      />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.noticeBox}>
          <Ionicons name="information-circle-outline" size={20} color={t.info} />
          <Text style={[styles.noticeText, { color: t.textSecondary }]}>
            This is a publicly available official brand offer. Redemption takes place directly on {brandOffer.brand_name}'s official channel (no Localji QR code required).
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Text style={[styles.brand, { color: t.info }]}>{brandOffer.brand_name}</Text>
          <Text style={[styles.title, { color: t.textWhite }]}>{brandOffer.title}</Text>
          <Text style={[styles.desc, { color: t.textSecondary }]}>{brandOffer.description}</Text>

          {brandOffer.coupon_code ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                triggerSelectionHaptic();
                const brandName = brandOffer.brand_name || 'this brand';
                const offerTitle = brandOffer.title ? `\n🔥 ${brandOffer.title}` : '';
                const linkLine = brandOffer.redemption_url ? `\n🔗 Redeem here: ${brandOffer.redemption_url}` : '';
                Share.share({
                  message: `🎉 Found an awesome deal on Localji! ✨\n\n🏷️ ${brandName}${offerTitle}\n🎟️ Promo Code: ${brandOffer.coupon_code}${linkLine}\n\n🧡 Discovered on Localji — Save more on your favourite brands!`,
                }).catch(() => {});
              }}
              style={[styles.codeBox, { backgroundColor: t.background, borderColor: t.gold }]}>
              <Text style={[styles.codeLabel, { color: t.textMuted }]}>PROMO CODE • TAP TO SHARE</Text>
              <Text selectable style={[styles.codeValue, { color: t.gold }]}>{brandOffer.coupon_code}</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: t.textMuted }]}>Valid Period</Text>
            <Text style={[styles.metaValue, { color: t.textWhite }]}>
              {formatDate(brandOffer.valid_from)} - {formatDate(brandOffer.valid_until)}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: t.textMuted }]}>Last Verified</Text>
            <Text style={[styles.metaValue, { color: t.textWhite }]}>
              {formatDate(brandOffer.last_verified_at)}
            </Text>
          </View>
        </View>

        {brandOffer.terms ? (
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.termsHeading, { color: t.gold }]}>TERMS & CONDITIONS</Text>
            <Text style={[styles.termsText, { color: t.textSecondary }]}>{brandOffer.terms}</Text>
          </View>
        ) : null}

        <CustomButton
          title={`Redeem on ${brandOffer.brand_name || 'Official Site'}`}
          onPress={handleOpenOfficial}
          icon="open-outline"
        />
      </ScrollView>
    </LinearGradient>
  );
};

export default BrandOfferDetailsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  noticeBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(74, 144, 226, 0.14)',
    borderColor: 'rgba(74, 144, 226, 0.45)',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  noticeText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  brand: {
    color: colors.info,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  title: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 6,
  },
  desc: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  codeBox: {
    marginTop: 14,
    marginBottom: 10,
    backgroundColor: colors.themecolor,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  codeLabel: {
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  codeValue: {
    color: colors.gold,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  metaLabel: { color: colors.textMuted, fontSize: 13 },
  metaValue: { color: colors.white, fontSize: 13, fontWeight: '700' },
  termsHeading: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  termsText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
