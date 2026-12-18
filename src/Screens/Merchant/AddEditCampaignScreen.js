import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import colors from '../../Utils/colors';
import { requestStoragePermission } from '../../Utils/permissions';
import { formatCurrency, isNonEmpty } from '../../Utils/validation';
import { fonts } from '../../Utils/typography';

const parseCleanNumber = val => {
  const cleaned = String(val ?? '').replace(/[^0-9.]/g, '').trim();
  if (!cleaned) return NaN;
  return Number(cleaned);
};

const isValidYmd = str => /^\d{4}-\d{2}-\d{2}$/.test(String(str || '').trim());

const addDaysYmd = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const PCT_PRESETS = ['10', '15', '20', '25', '30', '50'];
const FIXED_PRESETS = ['100', '200', '300', '500'];
const VALIDITY_PRESETS = [7, 14, 30, 60, 90];
const TERMS_SNIPPETS = [
  'Valid on dine-in & takeaway.',
  'Valid on weekends too.',
  'Cannot be combined with other offers.',
  'Valid all week.',
];

const AddEditCampaignScreen = props => {
  const existing = props?.route?.params?.campaign || null;
  const { SaveCampaign, save_campaign_loading, merchant_profile } = useMerchantContext();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;

  const defaultStart = new Date().toISOString().slice(0, 10);
  const defaultEnd = addDaysYmd(30);

  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [terms, setTerms] = useState(existing?.terms || '');
  const [discountType, setDiscountType] = useState(existing?.discount_type || 'percentage');
  const [discountValue, setDiscountValue] = useState(
    existing?.discount_value !== undefined && existing?.discount_value !== null
      ? String(existing.discount_value)
      : '',
  );
  const [minPurchase, setMinPurchase] = useState(
    existing?.min_purchase !== undefined && existing?.min_purchase !== null
      ? String(existing.min_purchase)
      : '',
  );
  const [maxDiscount, setMaxDiscount] = useState(
    existing?.max_discount !== undefined && existing?.max_discount !== null
      ? String(existing.max_discount)
      : '',
  );
  const [validFrom, setValidFrom] = useState(
    existing?.valid_from ? String(existing.valid_from).slice(0, 10) : defaultStart,
  );
  const [validUntil, setValidUntil] = useState(
    existing?.valid_until ? String(existing.valid_until).slice(0, 10) : defaultEnd,
  );
  const [activePresetDays, setActivePresetDays] = useState(existing ? null : 30);
  const [imageUrl, setImageUrl] = useState(existing?.image_url || '');

  useEffect(() => {
    if (existing) {
      setTitle(existing.title || '');
      setDescription(existing.description || '');
      setTerms(existing.terms || '');
      setDiscountType(existing.discount_type || 'percentage');
      setDiscountValue(
        existing.discount_value !== undefined && existing.discount_value !== null
          ? String(existing.discount_value)
          : '20',
      );
      setMinPurchase(
        existing.min_purchase !== undefined && existing.min_purchase !== null
          ? String(existing.min_purchase)
          : '0',
      );
      setMaxDiscount(
        existing.max_discount !== undefined && existing.max_discount !== null
          ? String(existing.max_discount)
          : '',
      );
      setValidFrom(
        existing.valid_from ? String(existing.valid_from).slice(0, 10) : defaultStart,
      );
      setValidUntil(
        existing.valid_until ? String(existing.valid_until).slice(0, 10) : defaultEnd,
      );
      setActivePresetDays(null);
      setImageUrl(existing.image_url || '');
    }
  }, [existing]);

  const handlePickCover = async () => {
    const granted = await requestStoragePermission();
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Permission Needed',
        textBody: 'Storage permission is needed to attach an offer cover image.',
      });
      return;
    }
    const res = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 900,
      maxHeight: 900,
      includeBase64: true,
    });
    const asset = res?.assets?.[0];
    if (asset?.base64) {
      const mime = asset.type || 'image/jpeg';
      setImageUrl(`data:${mime};base64,${asset.base64}`);
    } else if (asset?.uri) {
      setImageUrl(asset.uri);
    }
  };

  const handleAppendTerm = snippet => {
    triggerSelectionHaptic();
    setTerms(prev => {
      const clean = prev.trim();
      if (!clean) return snippet;
      if (clean.toLowerCase().includes(snippet.toLowerCase())) return prev;
      return `${clean} ${snippet}`;
    });
  };

  const handleSave = () => {
    if (!isNonEmpty(title)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Title Required',
        textBody: 'Enter a clear campaign headline (e.g. 20% Off Platters).',
      });
      return;
    }

    const dVal = parseCleanNumber(discountValue);
    if (Number.isNaN(dVal) || dVal <= 0) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Discount',
        textBody: 'Please enter a numeric discount greater than 0.',
      });
      return;
    }

    if (discountType === 'percentage' && dVal > 100) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Discount',
        textBody: 'Percentage discount cannot exceed 100%.',
      });
      return;
    }

    const minPur = minPurchase.trim() === '' ? 0 : parseCleanNumber(minPurchase);
    if (Number.isNaN(minPur) || minPur < 0) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Minimum Purchase',
        textBody: 'Minimum purchase cannot be negative.',
      });
      return;
    }

    const maxDisc = maxDiscount.trim() === '' ? null : parseCleanNumber(maxDiscount);
    if (maxDisc !== null && (Number.isNaN(maxDisc) || maxDisc < 0)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Max Discount',
        textBody: 'Maximum discount must be a valid non-negative number.',
      });
      return;
    }

    const fromClean = validFrom.trim();
    const untilClean = validUntil.trim();
    if (!isValidYmd(fromClean) || !isValidYmd(untilClean)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Dates',
        textBody: 'Use YYYY-MM-DD format for Valid From and Valid Until.',
      });
      return;
    }

    const fromIso = `${fromClean}T00:00:00.000Z`;
    const untilIso = `${untilClean}T23:59:59.000Z`;
    if (new Date(untilIso).getTime() <= new Date(fromIso).getTime()) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Date Range',
        textBody: 'Valid Until date must be after Valid From date.',
      });
      return;
    }

    SaveCampaign(
      {
        title: title.trim(),
        description: description.trim(),
        terms: terms.trim(),
        image_url: imageUrl,
        discount_type: discountType,
        discount_value: dVal,
        min_purchase: minPur,
        max_discount: maxDisc,
        total_limit: 0,
        per_user_limit: existing?.per_user_limit ?? 1,
        valid_from: fromIso,
        valid_until: untilIso,
      },
      existing?.id || null,
      props,
    );
  };

  const previewDiscountNum = parseCleanNumber(discountValue);
  const previewBadge =
    !Number.isNaN(previewDiscountNum) && previewDiscountNum > 0
      ? discountType === 'percentage'
        ? `${previewDiscountNum}% OFF`
        : `${formatCurrency(previewDiscountNum)} OFF`
      : discountType === 'percentage'
      ? '20% OFF'
      : '₹250 OFF';

  const discountChips = discountType === 'percentage' ? PCT_PRESETS : FIXED_PRESETS;

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title={existing ? 'Edit Offer' : 'Create Offer'}
        subtitle="MERCHANT STUDIO"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]}
        keyboardVerticalOffset={72}>
        {/* Live Customer Card Preview */}
        <View style={styles.previewWrap}>
          <Text style={[styles.sectionEyebrow, { color: t.gold }]}>LIVE CUSTOMER PREVIEW</Text>
          <View style={[styles.previewCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.coverPicker, { backgroundColor: t.surfaceLight }]}
              onPress={handlePickCover}>
              {imageUrl ? (
                <>
                  <Image source={{ uri: imageUrl }} style={styles.coverPreview} resizeMode="cover" />
                  <LinearGradient
                    colors={['rgba(0,0,0,0.05)', 'rgba(11,13,18,0.65)']}
                    style={styles.coverScrim}
                  />
                  <View style={styles.coverActionRow}>
                    <View style={styles.coverPill}>
                      <Ionicons name="camera-outline" size={13} color="#FFFFFF" />
                      <Text style={styles.coverPillText}>Change Photo</Text>
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.coverPlaceholder}>
                  <View style={[styles.coverIconCircle, { backgroundColor: t.goldFaint }]}>
                    <Ionicons name="image-outline" size={24} color={t.gold} />
                  </View>
                  <Text style={[styles.coverText, { color: t.textWhite }]}>
                    Add Offer Cover Photo
                  </Text>
                  <Text style={[styles.coverSub, { color: t.textMuted }]}>
                    Optional • Uses store photo if skipped
                  </Text>
                </View>
              )}
              <View style={[styles.previewBadge, { backgroundColor: t.gold }]}>
                <Text style={styles.previewBadgeText}>{previewBadge}</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.previewBody}>
              <Text style={[styles.previewTitle, { color: t.textWhite }]} numberOfLines={1}>
                {title.trim() || 'e.g. 20% Off Courtyard Platters'}
              </Text>
              <Text style={[styles.previewMeta, { color: t.textMuted }]} numberOfLines={1}>
                {merchant_profile?.business_name || 'Your Store'} • Min.{' '}
                {formatCurrency(parseCleanNumber(minPurchase) || 0)}
              </Text>
            </View>
          </View>
        </View>

        {/* Section 1: Offer Details */}
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Text style={[styles.cardHeading, { color: t.textWhite }]}>1. Offer Headline & Story</Text>
          <CustomInput
            label="Offer Title"
            placeholder="e.g. 20% Off Courtyard Platters"
            value={title}
            onChangeText={setTitle}
          />
          <CustomInput
            label="Description (Optional)"
            placeholder="What's included and when it's valid..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={2}
          />
        </View>

        {/* Section 2: Discount Builder */}
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Text style={[styles.cardHeading, { color: t.textWhite }]}>2. Discount Setup</Text>
          <Text style={[styles.label, { color: t.gold }]}>DISCOUNT TYPE</Text>
          <View style={styles.typeRow}>
            {[
              { key: 'percentage', label: 'Percentage (%)' },
              { key: 'fixed', label: 'Flat Amount (₹)' },
            ].map(opt => {
              const active = discountType === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  activeOpacity={0.85}
                  style={[
                    styles.typeBtn,
                    { borderColor: t.border, backgroundColor: t.surfaceLight },
                    active && { backgroundColor: t.gold, borderColor: t.gold },
                  ]}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setDiscountType(opt.key);
                  }}>
                  <Text
                    style={[
                      styles.typeText,
                      { color: t.textSecondary },
                      active && { color: '#FFFFFF', fontWeight: '800' },
                    ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}>
            {discountChips.map(val => {
              const selected = discountValue.trim() === val;
              return (
                <TouchableOpacity
                  key={val}
                  activeOpacity={0.85}
                  style={[
                    styles.quickChip,
                    { borderColor: t.border, backgroundColor: t.surfaceLight },
                    selected && { borderColor: t.gold, backgroundColor: t.goldFaint },
                  ]}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setDiscountValue(val);
                  }}>
                  <Text
                    style={[
                      styles.quickChipText,
                      { color: selected ? t.gold : t.textSecondary },
                    ]}>
                    {discountType === 'percentage' ? `${val}% OFF` : `₹${val} OFF`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <CustomInput
            label={discountType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
            placeholder={discountType === 'percentage' ? 'e.g. 20' : 'e.g. 250'}
            value={discountValue}
            onChangeText={setDiscountValue}
            keyboardType="numeric"
          />

          <View style={styles.twoColRow}>
            <View style={styles.twoColCell}>
              <CustomInput
                label="Min. Bill (₹)"
                placeholder="0"
                value={minPurchase}
                onChangeText={setMinPurchase}
                keyboardType="numeric"
              />
            </View>
            {discountType === 'percentage' ? (
              <View style={styles.twoColCell}>
                <CustomInput
                  label="Max Cap (₹)"
                  placeholder="Optional"
                  value={maxDiscount}
                  onChangeText={setMaxDiscount}
                  keyboardType="numeric"
                />
              </View>
            ) : null}
          </View>
        </View>

        {/* Section 3: Validity & Terms */}
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
          <Text style={[styles.cardHeading, { color: t.textWhite }]}>3. Schedule & Terms</Text>
          <Text style={[styles.label, { color: t.gold }]}>OFFER DURATION</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}>
            {VALIDITY_PRESETS.map(days => {
              const selected = activePresetDays === days;
              return (
                <TouchableOpacity
                  key={days}
                  activeOpacity={0.85}
                  style={[
                    styles.quickChip,
                    { borderColor: t.border, backgroundColor: t.surfaceLight },
                    selected && { borderColor: t.gold, backgroundColor: t.goldFaint },
                  ]}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setActivePresetDays(days);
                    setValidFrom(defaultStart);
                    setValidUntil(addDaysYmd(days));
                  }}>
                  <Text
                    style={[
                      styles.quickChipText,
                      { color: selected ? t.gold : t.textSecondary },
                    ]}>
                    {days} Days
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.twoColRow}>
            <View style={styles.twoColCell}>
              <CustomInput
                label="Valid From"
                placeholder="YYYY-MM-DD"
                value={validFrom}
                onChangeText={text => {
                  setActivePresetDays(null);
                  setValidFrom(text);
                }}
              />
            </View>
            <View style={styles.twoColCell}>
              <CustomInput
                label="Valid Until"
                placeholder="YYYY-MM-DD"
                value={validUntil}
                onChangeText={text => {
                  setActivePresetDays(null);
                  setValidUntil(text);
                }}
              />
            </View>
          </View>

          <Text style={[styles.label, { color: t.gold }]}>QUICK TERMS (TAP TO ADD)</Text>
          <View style={styles.termsChipWrap}>
            {TERMS_SNIPPETS.map(snippet => (
              <TouchableOpacity
                key={snippet}
                activeOpacity={0.85}
                style={[styles.termChip, { borderColor: t.border, backgroundColor: t.surfaceLight }]}
                onPress={() => handleAppendTerm(snippet)}>
                <Ionicons name="add" size={13} color={t.gold} />
                <Text style={[styles.termChipText, { color: t.textSecondary }]} numberOfLines={1}>
                  {snippet}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <CustomInput
            label="Terms & Conditions (Optional)"
            placeholder="e.g. Valid on dine-in only."
            value={terms}
            onChangeText={setTerms}
            multiline
            numberOfLines={2}
          />

          <View style={[styles.infoBanner, { backgroundColor: t.goldFaint, borderColor: t.border }]}>
            <Ionicons name="infinite-outline" size={18} color={t.gold} />
            <Text style={[styles.infoBannerText, { color: t.textSecondary }]}>
              Active throughout your chosen dates. You can edit or pause anytime.
            </Text>
          </View>

          <CustomButton
            title={existing ? 'Update Offer' : 'Publish Offer'}
            onPress={handleSave}
            loading={save_campaign_loading}
            icon="checkmark-circle-outline"
          />
        </View>
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default AddEditCampaignScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  previewWrap: { marginBottom: 14 },
  sectionEyebrow: {
    fontFamily: fonts.heading,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  previewCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  coverPicker: {
    height: 150,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  coverPreview: { width: '100%', height: '100%' },
  coverScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
  },
  coverActionRow: {
    position: 'absolute',
    bottom: 10,
    right: 10,
  },
  coverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  coverPillText: {
    fontFamily: fonts.heading,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  coverPlaceholder: { alignItems: 'center', gap: 5 },
  coverIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverText: { fontFamily: fonts.heading, fontSize: 13, fontWeight: '800' },
  coverSub: { fontFamily: fonts.medium, fontSize: 11 },
  previewBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  previewBadgeText: {
    fontFamily: fonts.heading,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  previewBody: {
    padding: 12,
    gap: 3,
  },
  previewTitle: {
    fontFamily: fonts.display,
    fontSize: 15,
    fontWeight: '800',
  },
  previewMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  cardHeading: {
    fontFamily: fonts.display,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 12,
  },
  label: {
    fontFamily: fonts.heading,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  typeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  typeText: { fontFamily: fonts.heading, fontSize: 13, fontWeight: '700' },
  chipScroll: {
    gap: 8,
    paddingBottom: 12,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickChipText: {
    fontFamily: fonts.heading,
    fontSize: 12,
    fontWeight: '800',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  twoColCell: {
    flex: 1,
  },
  termsChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  termChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  termChipText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    fontWeight: '600',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  infoBannerText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
});
