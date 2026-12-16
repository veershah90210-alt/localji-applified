import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { launchImageLibrary } from 'react-native-image-picker';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import colors from '../../Utils/colors';
import { requestStoragePermission } from '../../Utils/permissions';
import { isNonEmpty } from '../../Utils/validation';

const parseCleanNumber = val => {
  const cleaned = String(val ?? '').replace(/[^0-9.]/g, '').trim();
  if (!cleaned) return NaN;
  return Number(cleaned);
};

const isValidYmd = str => /^\d{4}-\d{2}-\d{2}$/.test(String(str || '').trim());

const addDaysYmd = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const AddEditCampaignScreen = props => {
  const existing = props?.route?.params?.campaign || null;
  const { SaveCampaign, save_campaign_loading } = useMerchantContext();
  const { theme } = useBasicContext();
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
  const [totalLimit, setTotalLimit] = useState(
    existing?.total_limit !== undefined && existing?.total_limit !== null
      ? String(existing.total_limit)
      : '',
  );
  const [perUserLimit, setPerUserLimit] = useState(
    existing?.per_user_limit !== undefined && existing?.per_user_limit !== null
      ? String(existing.per_user_limit)
      : '',
  );
  const [validFrom, setValidFrom] = useState(
    existing?.valid_from ? String(existing.valid_from).slice(0, 10) : defaultStart,
  );
  const [validUntil, setValidUntil] = useState(
    existing?.valid_until ? String(existing.valid_until).slice(0, 10) : defaultEnd,
  );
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
      setTotalLimit(
        existing.total_limit !== undefined && existing.total_limit !== null
          ? String(existing.total_limit)
          : '100',
      );
      setPerUserLimit(
        existing.per_user_limit !== undefined && existing.per_user_limit !== null
          ? String(existing.per_user_limit)
          : '1',
      );
      setValidFrom(
        existing.valid_from ? String(existing.valid_from).slice(0, 10) : defaultStart,
      );
      setValidUntil(
        existing.valid_until ? String(existing.valid_until).slice(0, 10) : defaultEnd,
      );
      setImageUrl(existing.image_url || '');
    }
  }, [existing]);

  const handlePickCover = async () => {
    const granted = await requestStoragePermission();
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Permission Required',
        textBody: 'Storage permission is needed to select a campaign cover photo.',
      });
      return;
    }
    const res = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 900,
      maxHeight: 600,
      includeBase64: true,
      selectionLimit: 1,
    });
    const asset = res?.assets?.[0];
    if (asset?.base64) {
      const mime = asset.type || 'image/jpeg';
      setImageUrl(`data:${mime};base64,${asset.base64}`);
    } else if (asset?.uri) {
      setImageUrl(asset.uri);
    }
  };

  const handleSave = () => {
    if (!isNonEmpty(title)) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Missing Title',
        textBody: 'Please enter a campaign title.',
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

    const tLim = parseCleanNumber(totalLimit);
    if (Number.isNaN(tLim) || tLim <= 0) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Limit',
        textBody: 'Total coupon limit must be at least 1.',
      });
      return;
    }

    const pLim = parseCleanNumber(perUserLimit || '1');
    if (Number.isNaN(pLim) || pLim < 1) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Per-User Limit',
        textBody: 'Per-user claim limit must be at least 1.',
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
        total_limit: Math.floor(tLim),
        per_user_limit: Math.floor(pLim),
        valid_from: fromIso,
        valid_until: untilIso,
      },
      existing?.id || null,
      props,
    );
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader
        title={existing ? 'Edit Campaign' : 'New Campaign'}
        subtitle="COUPON CONFIGURATION"
        onBack={() => props.navigation.goBack()}
      />
      <KeyboardAwareContainer
        contentContainerStyle={styles.scroll}
        keyboardVerticalOffset={72}>
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
            <TouchableOpacity
              style={[styles.coverPicker, { borderColor: t.border, backgroundColor: t.background }]}
              onPress={handlePickCover}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.coverPreview} />
              ) : (
                <View style={styles.coverPlaceholder}>
                  <Ionicons name="image-outline" size={28} color={t.gold} />
                  <Text style={[styles.coverText, { color: t.gold }]}>
                    Tap to add Offer Cover Image
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <CustomInput
              label="Campaign Title"
              placeholder="e.g. 20% Off Courtyard Platters"
              value={title}
              onChangeText={setTitle}
            />
            <CustomInput
              label="Description"
              placeholder="What's included and when it's valid..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
            />

            <Text style={[styles.label, { color: t.gold }]}>DISCOUNT TYPE</Text>
            <View style={styles.typeRow}>
              {[
                { key: 'percentage', label: 'Percentage (%)' },
                { key: 'fixed', label: 'Fixed Amount (₹)' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.typeBtn,
                    { borderColor: t.border, backgroundColor: t.background },
                    discountType === opt.key && { backgroundColor: t.gold, borderColor: t.gold },
                  ]}
                  onPress={() => setDiscountType(opt.key)}>
                  <Text
                    style={[
                      styles.typeText,
                      { color: t.textSecondary },
                      discountType === opt.key && { color: t.white, fontWeight: '800' },
                    ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <CustomInput
              label={discountType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
              placeholder={discountType === 'percentage' ? 'e.g. 20' : 'e.g. 250'}
              value={discountValue}
              onChangeText={setDiscountValue}
              keyboardType="numeric"
            />
            <CustomInput
              label="Minimum Purchase (₹)"
              placeholder="e.g. 300"
              value={minPurchase}
              onChangeText={setMinPurchase}
              keyboardType="numeric"
            />
            <CustomInput
              label="Maximum Discount Cap (₹, optional)"
              placeholder="e.g. 150"
              value={maxDiscount}
              onChangeText={setMaxDiscount}
              keyboardType="numeric"
            />
            <CustomInput
              label="Total Coupon Limit"
              placeholder="e.g. 100"
              value={totalLimit}
              onChangeText={setTotalLimit}
              keyboardType="numeric"
            />
            <CustomInput
              label="Per-User Claim Limit"
              placeholder="e.g. 1"
              value={perUserLimit}
              onChangeText={setPerUserLimit}
              keyboardType="numeric"
            />

            <Text style={[styles.label, { color: t.gold }]}>QUICK VALIDITY PRESETS</Text>
            <View style={styles.presetRow}>
              {[7, 30, 90].map(days => (
                <TouchableOpacity
                  key={days}
                  style={[styles.presetChip, { borderColor: t.gold, backgroundColor: t.goldFaint }]}
                  onPress={() => {
                    setValidFrom(defaultStart);
                    setValidUntil(addDaysYmd(days));
                  }}>
                  <Text style={[styles.presetText, { color: t.gold }]}>{days} Days</Text>
                </TouchableOpacity>
              ))}
            </View>

            <CustomInput
              label="Valid From (YYYY-MM-DD)"
              placeholder="YYYY-MM-DD"
              value={validFrom}
              onChangeText={setValidFrom}
            />
            <CustomInput
              label="Valid Until (YYYY-MM-DD)"
              placeholder="YYYY-MM-DD"
              value={validUntil}
              onChangeText={setValidUntil}
            />
            <CustomInput
              label="Terms & Conditions"
              placeholder="e.g. Valid on dine-in only. Cannot be combined with other offers."
              value={terms}
              onChangeText={setTerms}
              multiline
              numberOfLines={2}
            />

            <CustomButton
              title={existing ? 'Update Campaign' : 'Publish Campaign'}
              onPress={handleSave}
              loading={save_campaign_loading}
            />
          </View>
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default AddEditCampaignScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  coverPicker: {
    height: 140,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: colors.themecolor,
  },
  coverPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  coverPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  coverText: { color: colors.gold, fontSize: 12, fontWeight: '700' },
  label: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  typeBtnActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  typeText: { color: colors.textSecondary, fontWeight: '700', fontSize: 13 },
  typeTextActive: { color: colors.themecolor },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  presetChip: {
    backgroundColor: colors.goldFaint,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  presetText: { color: colors.gold, fontSize: 12, fontWeight: '700' },
});
