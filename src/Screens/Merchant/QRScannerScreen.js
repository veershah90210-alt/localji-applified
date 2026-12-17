import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Alert,
  Keyboard,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { Camera } from 'react-native-camera-kit';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useMerchantContext } from '../../context/merchant_context';
import { useBasicContext } from '../../context/basic_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomInput from '../../Component/CustomInput';
import CustomButton from '../../Component/CustomButton';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import colors from '../../Utils/colors';
import { requestCameraPermission } from '../../Utils/permissions';
import { formatCurrency } from '../../Utils/validation';

const QRScannerScreen = props => {
  const {
    ValidateCouponQR,
    ConfirmCouponRedemption,
    ClearQRValidation,
    validate_qr_loading,
    qr_validation_result,
    qr_validation_error,
    confirm_redemption_loading,
  } = useMerchantContext();
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;

  const [hasCameraPerm, setHasCameraPerm] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [purchaseAmount, setPurchaseAmount] = useState('');

  useEffect(() => {
    return () => ClearQRValidation();
  }, []);

  const handleOpenCamera = async () => {
    const granted = await requestCameraPermission();
    setHasCameraPerm(granted);
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Camera Permission Needed',
        textBody: 'Please allow camera access or enter the coupon token manually.',
      });
      return;
    }
    ClearQRValidation();
    setScannerOpen(true);
  };

  const handleBarCodeRead = event => {
    const code = event?.nativeEvent?.codeStringValue;
    if (code && !validate_qr_loading) {
      setScannerOpen(false);
      setManualToken(code);
      ValidateCouponQR(code, props);
    }
  };

  const handleManualValidate = () => {
    Keyboard.dismiss();
    if (!manualToken.trim()) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Token Required',
        textBody: 'Scan a QR code or enter the coupon QR token.',
      });
      return;
    }
    ValidateCouponQR(manualToken.trim(), props);
  };

  const handleConfirm = async () => {
    Keyboard.dismiss();
    const amt = Number(purchaseAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Invalid Amount',
        textBody: 'Enter the customer purchase bill amount.',
      });
      return;
    }
    Alert.alert(
      'Confirm Coupon Redemption',
      `Redeem ${qr_validation_result.coupon_code} for bill ${formatCurrency(amt)} (Discount: ${formatCurrency(estimatedDiscount)})? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Redeem',
          onPress: async () => {
            const res = await ConfirmCouponRedemption(
              qr_validation_result.qr_token,
              amt,
              props,
            );
            if (res) {
              setManualToken('');
              setPurchaseAmount('');
            }
          },
        },
      ],
    );
  };

  const billAmt = Number(purchaseAmount);
  const minPurchase = Number(qr_validation_result?.min_purchase || 0);
  const belowMin =
    qr_validation_result &&
    purchaseAmount.trim() !== '' &&
    !Number.isNaN(billAmt) &&
    billAmt < minPurchase;
  let estimatedDiscount = 0;
  if (qr_validation_result && !Number.isNaN(billAmt) && billAmt >= minPurchase && billAmt > 0) {
    if (qr_validation_result.discount_type === 'percentage') {
      estimatedDiscount = (billAmt * Number(qr_validation_result.discount_value)) / 100;
      if (
        qr_validation_result.max_discount !== null &&
        qr_validation_result.max_discount !== undefined
      ) {
        estimatedDiscount = Math.min(estimatedDiscount, Number(qr_validation_result.max_discount));
      }
      estimatedDiscount = Math.min(estimatedDiscount, billAmt);
    } else {
      estimatedDiscount = Math.min(Number(qr_validation_result.discount_value), billAmt);
    }
    estimatedDiscount = Math.round(estimatedDiscount * 100) / 100;
  }

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="QR Scanner" subtitle="VALIDATE & REDEEM" />

      <KeyboardAwareContainer
        contentContainerStyle={[styles.scroll, { paddingBottom: 110 + insets.bottom }]}>
        {scannerOpen && hasCameraPerm ? (
          <View style={styles.cameraWrap}>
            <Camera
              style={styles.camera}
              scanBarcode
              onReadCode={handleBarCodeRead}
              showFrame
              laserColor={t.gold}
              frameColor={t.gold}
            />
            <CustomButton
              title="Close Camera"
              variant="outline"
              onPress={() => setScannerOpen(false)}
              style={styles.closeCamBtn}
            />
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Ionicons
              name="qr-code-outline"
              size={48}
              color={t.gold}
              style={styles.centerIcon}
            />
            <Text style={[styles.heading, { color: t.textWhite }]}>Step 1: Scan Customer QR</Text>
            <CustomButton
              title="Open Camera Scanner"
              icon="camera-outline"
              onPress={handleOpenCamera}
              style={styles.scanBtn}
            />

            <Text style={[styles.orText, { color: t.textMuted }]}>
              OR ENTER QR TOKEN / COUPON CODE
            </Text>

            <CustomInput
              label="QR Token or Coupon Code"
              placeholder="e.g. LOC-8F2A or scan QR"
              value={manualToken}
              onChangeText={setManualToken}
              autoCapitalize="none"
            />
            <CustomButton
              title="Validate Coupon"
              variant="outline"
              onPress={handleManualValidate}
              loading={validate_qr_loading}
            />
          </View>
        )}

        {qr_validation_error ? (
          <View style={[styles.errorCard, { borderColor: t.danger }]}>
            <Ionicons name="alert-circle-outline" size={24} color={t.danger} />
            <Text style={[styles.errorText, { color: t.danger }]}>{qr_validation_error}</Text>
          </View>
        ) : null}

        {qr_validation_result ? (
          <View style={[styles.resultCard, { backgroundColor: t.surface, borderColor: t.success }]}>
            <View style={styles.validBadge}>
              <Ionicons name="checkmark-circle" size={18} color={t.success} />
              <Text style={[styles.validText, { color: t.success }]}>
                VALID COUPON — READY TO REDEEM
              </Text>
            </View>

            <Text style={[styles.campTitle, { color: t.textWhite }]}>
              {qr_validation_result.campaign_title}
            </Text>
            <Text style={[styles.custInfo, { color: t.gold }]}>
              Customer: {qr_validation_result.customer_name} ({qr_validation_result.coupon_code})
            </Text>
            <Text style={[styles.ruleText, { color: t.textSecondary }]}>
              Discount:{' '}
              {qr_validation_result.discount_type === 'percentage'
                ? `${qr_validation_result.discount_value}%`
                : formatCurrency(qr_validation_result.discount_value)}{' '}
              | Min Purchase: {formatCurrency(qr_validation_result.min_purchase || 0)}
              {qr_validation_result.max_discount
                ? ` | Max Discount: ${formatCurrency(qr_validation_result.max_discount)}`
                : ''}
            </Text>

            <CustomInput
              label="Step 2: Customer Bill Amount (₹)"
              placeholder="e.g. 850"
              value={purchaseAmount}
              onChangeText={setPurchaseAmount}
              keyboardType="numeric"
              style={styles.amtInput}
            />

            {belowMin ? (
              <Text style={styles.minWarning}>
                Minimum purchase of {formatCurrency(minPurchase)} is required.
              </Text>
            ) : estimatedDiscount > 0 ? (
              <View style={styles.previewBox}>
                <Text style={styles.previewText}>
                  Discount: {formatCurrency(estimatedDiscount)} • Final Bill:{' '}
                  {formatCurrency(Math.max(0, billAmt - estimatedDiscount))}
                </Text>
              </View>
            ) : null}

            <View style={styles.actionRow}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={ClearQRValidation}
                style={styles.halfBtn}
              />
              <CustomButton
                title="Confirm Redemption"
                variant="success"
                onPress={handleConfirm}
                loading={confirm_redemption_loading}
                style={styles.halfBtn}
              />
            </View>
          </View>
        ) : null}
      </KeyboardAwareContainer>
    </LinearGradient>
  );
};

export default QRScannerScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 100 },
  cameraWrap: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.gold,
    marginBottom: 16,
  },
  camera: { width: '100%', height: 340 },
  closeCamBtn: { margin: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  centerIcon: { alignSelf: 'center', marginBottom: 10 },
  heading: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  scanBtn: { marginBottom: 16 },
  orText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 14,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(231, 76, 60, 0.16)',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    marginTop: 14,
  },
  errorText: { flex: 1, color: colors.danger, fontWeight: '700', fontSize: 13 },
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 16,
    marginTop: 16,
    borderWidth: 1.5,
    borderColor: colors.success,
  },
  validBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  validText: { color: colors.success, fontSize: 12, fontWeight: '800' },
  campTitle: { color: colors.white, fontSize: 18, fontWeight: '800' },
  custInfo: { color: colors.gold, fontSize: 13, fontWeight: '600', marginTop: 4 },
  ruleText: { color: colors.textSecondary, fontSize: 12, marginTop: 6, lineHeight: 18 },
  amtInput: { marginTop: 14 },
  minWarning: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  previewBox: {
    backgroundColor: 'rgba(39, 174, 96, 0.14)',
    borderWidth: 1,
    borderColor: colors.success,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  previewText: {
    color: colors.success,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  actionRow: { flexDirection: 'row', gap: 10 },
  halfBtn: { flex: 1 },
});
