import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Keyboard,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Geolocation from '@react-native-community/geolocation';
import axios from 'axios';
import CustomInput from './CustomInput';
import CustomButton from './CustomButton';
import { useBasicContext } from '../context/basic_context';
import { requestLocationPermission } from '../Utils/permissions';
import { triggerSelectionHaptic } from '../Utils/haptics';
import colors from '../Utils/colors';
import { ACCEPT_HEADER, BASE_URL } from '../Utils/baseUrl';

const DEFAULT_LAT = 20.5937;
const DEFAULT_LNG = 78.9629;

const getPosition = highAccuracy =>
  new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      pos => resolve(pos),
      err => reject(err),
      {
        enableHighAccuracy: highAccuracy,
        timeout: highAccuracy ? 7000 : 12000,
        maximumAge: highAccuracy ? 30000 : 120000,
      },
    );
  });

const buildPreviewHtml = (lat, lng) => `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #eef2f6; }
    .maplibregl-ctrl-attrib, .maplibregl-ctrl-logo { display: none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = new maplibregl.Map({
      container: 'map',
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [${lng}, ${lat}],
      zoom: 14,
      interactive: false,
      attributionControl: false
    });
    var pinEl = document.createElement('div');
    pinEl.style.cssText = 'width:20px;height:20px;border-radius:50%;background:#FC8019;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);';
    var marker = new maplibregl.Marker({ element: pinEl }).setLngLat([${lng}, ${lat}]).addTo(map);
    window.updatePreview = function(nLat, nLng, zoom) {
      map.jumpTo({ center: [nLng, nLat], zoom: zoom || 15 });
      marker.setLngLat([nLng, nLat]);
    };
  </script>
</body>
</html>`;

const buildInteractiveHtml = (lat, lng, initialZoom) => `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #eef2f6; }
    .maplibregl-ctrl-attrib { font-size: 9px !important; opacity: 0.6; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = new maplibregl.Map({
      container: 'map',
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [${lng}, ${lat}],
      zoom: ${initialZoom},
      pitchWithRotate: false,
      dragRotate: false,
      attributionControl: { compact: true }
    });
    function postCenter() {
      var c = map.getCenter();
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'move',
          lat: Number(c.lat.toFixed(6)),
          lng: Number(c.lng.toFixed(6))
        }));
      }
    }
    map.on('move', postCenter);
    map.on('moveend', postCenter);
    map.on('click', function(e) {
      map.easeTo({ center: [e.lngLat.lng, e.lngLat.lat], duration: 300 });
    });
    window.moveToCoords = function(nLat, nLng, zoom) {
      map.flyTo({ center: [nLng, nLat], zoom: zoom || 17, duration: 650 });
    };
  </script>
</body>
</html>`;

/**
 * Clean interactive map pin + detailed address input for merchants.
 * 1. Starts pin at selected city's center.
 * 2. Opens full-screen draggable map with a landmark search bar and GPS target button.
 * 3. Owner manually enters the detailed store address below.
 */
const StoreAddressPicker = ({
  address = '',
  city = '',
  latitude = null,
  longitude = null,
  addressSource = 'city_center',
  disabled = false,
  onChange,
}) => {
  const { theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;

  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [draftLat, setDraftLat] = useState(latitude ?? DEFAULT_LAT);
  const [draftLng, setDraftLng] = useState(longitude ?? DEFAULT_LNG);
  const [searchQuery, setSearchQuery] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [searchNote, setSearchNote] = useState('');
  const [modalKeyboardOpen, setModalKeyboardOpen] = useState(false);

  const previewWebRef = useRef(null);
  const modalWebRef = useRef(null);
  const timerRef = useRef(null);

  const hasCoords = latitude != null && longitude != null;
  const isPinConfirmed =
    hasCoords &&
    (addressSource === 'map_pin' ||
      addressSource === 'gps' ||
      addressSource === 'openstreetmap');

  useEffect(() => {
    if (hasCoords && previewWebRef.current) {
      const z = isPinConfirmed ? 16 : 12;
      previewWebRef.current.injectJavaScript(
        `window.updatePreview && window.updatePreview(${Number(latitude)}, ${Number(longitude)}, ${z}); true;`,
      );
    }
  }, [latitude, longitude, hasCoords, isPinConfirmed]);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEv, () => setModalKeyboardOpen(true));
    const hideSub = Keyboard.addListener(hideEv, () => setModalKeyboardOpen(false));
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const previewHtml = useMemo(
    () => buildPreviewHtml(latitude ?? DEFAULT_LAT, longitude ?? DEFAULT_LNG),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const modalHtml = useMemo(
    () =>
      buildInteractiveHtml(
        latitude ?? DEFAULT_LAT,
        longitude ?? DEFAULT_LNG,
        isPinConfirmed ? 17 : 13,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mapModalVisible],
  );

  const emit = patch => {
    if (!onChange) return;
    onChange({
      address,
      city,
      latitude,
      longitude,
      address_source: addressSource,
      ...patch,
    });
  };

  const openMapModal = () => {
    if (disabled || !city) return;
    triggerSelectionHaptic();
    Keyboard.dismiss();
    setDraftLat(latitude ?? DEFAULT_LAT);
    setDraftLng(longitude ?? DEFAULT_LNG);
    setSearchQuery('');
    setPredictions([]);
    setSearchNote('');
    setModalKeyboardOpen(false);
    setMapModalVisible(true);
  };

  const closeMapModal = () => {
    Keyboard.dismiss();
    setMapModalVisible(false);
  };

  const handleSearchChange = text => {
    setSearchQuery(text);
    setSearchNote('');
    if (timerRef.current) clearTimeout(timerRef.current);
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setPredictions([]);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await axios.get(`${BASE_URL}places/autocomplete`, {
          headers: { Accept: ACCEPT_HEADER },
          params: { input: trimmed, city: city || undefined },
        });
        const items = Array.isArray(res.data?.data) ? res.data.data : [];
        setPredictions(items);
        if (items.length === 0) {
          setSearchNote(
            'No match found. Try a well-known nearby landmark, chowk, or main road, or drag the map manually.',
          );
        }
      } catch (_err) {
        setPredictions([]);
        setSearchNote('Search unavailable right now. Drag the map manually to place your pin.');
      } finally {
        setSearching(false);
      }
    }, 300);
  };

  const moveModalMap = (lat, lng, zoom = 17) => {
    setDraftLat(lat);
    setDraftLng(lng);
    modalWebRef.current?.injectJavaScript(
      `window.moveToCoords && window.moveToCoords(${Number(lat)}, ${Number(lng)}, ${zoom}); true;`,
    );
  };

  const handleSelectPrediction = async pred => {
    triggerSelectionHaptic();
    Keyboard.dismiss();
    setPredictions([]);
    setSearchQuery(pred.main_text || pred.description || '');
    setSearchNote('');

    if (pred.latitude != null && pred.longitude != null) {
      moveModalMap(pred.latitude, pred.longitude, 17);
      return;
    }
    try {
      const res = await axios.get(`${BASE_URL}places/details`, {
        headers: { Accept: ACCEPT_HEADER },
        params: { place_id: pred.place_id },
      });
      const d = res.data?.data;
      if (d?.latitude != null && d?.longitude != null) {
        moveModalMap(d.latitude, d.longitude, 17);
      }
    } catch (_err) {
      setSearchNote('Could not jump to that landmark. Drag the map manually to place the pin.');
    }
  };

  const handleJumpToGps = async () => {
    if (detectingGps) return;
    triggerSelectionHaptic();
    Keyboard.dismiss();
    setSearchNote('');
    const granted = await requestLocationPermission();
    if (!granted) {
      setSearchNote('Location permission denied. Search a nearby landmark or drag the map.');
      return;
    }
    setDetectingGps(true);
    try {
      let pos;
      try {
        pos = await getPosition(false);
      } catch (_err) {
        pos = await getPosition(true);
      }
      moveModalMap(pos.coords.latitude, pos.coords.longitude, 17);
    } catch (_err) {
      setSearchNote('Unable to get GPS fix. Ensure GPS is enabled or search a nearby landmark.');
    } finally {
      setDetectingGps(false);
    }
  };

  const handleConfirmPin = () => {
    triggerSelectionHaptic();
    Keyboard.dismiss();
    emit({
      latitude: Number(draftLat),
      longitude: Number(draftLng),
      address_source: 'map_pin',
    });
    setMapModalVisible(false);
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: t.gold }]}>STORE MAP PIN *</Text>

      {/* Clear accuracy & how-to note for the owner */}
      <View
        style={[
          styles.accuracyBanner,
          { backgroundColor: t.goldFaint, borderColor: t.border },
        ]}>
        <Ionicons name="navigate-circle-outline" size={18} color={t.gold} style={{ marginTop: 1 }} />
        <Text style={[styles.accuracyText, { color: t.textSecondary }]}>
          Customers use this pin for directions. Tap the map below, search a{' '}
          <Text style={{ fontWeight: '700', color: t.textWhite }}>nearby landmark or road</Text>{' '}
          to jump close, then drag the pin accurately onto your exact shop.
        </Text>
      </View>

      {!city ? (
        <View
          style={[
            styles.emptyPinBox,
            { backgroundColor: t.background, borderColor: t.border },
          ]}>
          <Ionicons name="map-outline" size={20} color={t.textMuted} />
          <Text style={[styles.emptyPinText, { color: t.textMuted }]}>
            Select your city above first — the map will open at the city centre so you can place your exact pin.
          </Text>
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.9}
          disabled={disabled}
          onPress={openMapModal}
          style={[
            styles.previewCard,
            {
              backgroundColor: t.background,
              borderColor: isPinConfirmed ? t.success || '#16A34A' : t.gold,
            },
          ]}>
          <View style={styles.previewMapWrap} pointerEvents="none">
            <WebView
              ref={previewWebRef}
              source={{ html: previewHtml }}
              style={styles.previewWebView}
              scrollEnabled={false}
              javaScriptEnabled
              androidLayerType="hardware"
              originWhitelist={['*']}
            />
          </View>

          <View
            style={[
              styles.previewFooter,
              { backgroundColor: t.surface, borderTopColor: t.border },
            ]}>
            <View style={styles.previewStatusLeft}>
              <Ionicons
                name={isPinConfirmed ? 'checkmark-circle' : 'alert-circle-outline'}
                size={18}
                color={isPinConfirmed ? t.success || '#16A34A' : '#D97706'}
              />
              <View style={styles.previewTextWrap}>
                <Text style={[styles.previewTitle, { color: t.textWhite }]}>
                  {isPinConfirmed
                    ? 'Exact Store Pin Confirmed'
                    : `Currently at ${city} Centre (Approximate)`}
                </Text>
                <Text style={[styles.previewSub, { color: t.textSecondary }]}>
                  {isPinConfirmed
                    ? `Saved pin: ${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`
                    : 'Tap here to move pin to your exact store'}
                </Text>
              </View>
            </View>
            <View style={[styles.openMapPill, { backgroundColor: t.goldFaint }]}>
              <Text style={[styles.openMapText, { color: t.gold }]}>
                {isPinConfirmed ? 'Adjust Pin' : 'Pin on Map'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      )}

      <CustomInput
        label="Detailed Store Address *"
        placeholder="Shop / Floor No., Building Name, Street, Area, Nearby Landmark"
        value={address}
        onChangeText={val => emit({ address: val })}
        multiline
        numberOfLines={3}
        icon="location-outline"
        editable={!disabled}
      />

      {/* Full-Screen Interactive Map Modal (Flex layout so search never clips) */}
      <Modal
        visible={mapModalVisible}
        animationType="slide"
        onRequestClose={closeMapModal}>
        <View style={[styles.modalContainer, { backgroundColor: t.background }]}>
          {/* Top Solid Search Header (never overlapped by map or bottom sheet) */}
          <View
            style={[
              styles.searchHeader,
              {
                backgroundColor: t.surface,
                borderBottomColor: t.border,
                paddingTop: Math.max(insets.top + 8, 14),
              },
            ]}>
            <View
              style={[
                styles.searchBarRow,
                { backgroundColor: t.background, borderColor: t.border },
              ]}>
              <TouchableOpacity onPress={closeMapModal} style={styles.closeIconBtn}>
                <Ionicons name="arrow-back" size={20} color={t.textWhite} />
              </TouchableOpacity>
              <TextInput
                value={searchQuery}
                onChangeText={handleSearchChange}
                placeholder={`Search nearby landmark or road in ${city || 'city'}...`}
                placeholderTextColor={t.textMuted}
                style={[styles.searchInput, { color: t.textWhite }]}
                returnKeyType="search"
                autoCorrect={false}
              />
              {searching ? (
                <ActivityIndicator size="small" color={t.gold} style={styles.searchLoader} />
              ) : searchQuery.length > 0 ? (
                <TouchableOpacity
                  onPress={() => {
                    setSearchQuery('');
                    setPredictions([]);
                    setSearchNote('');
                  }}
                  style={styles.closeIconBtn}>
                  <Ionicons name="close-circle" size={18} color={t.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>

            <Text style={[styles.searchHelperText, { color: t.textSecondary }]}>
              Search a nearby landmark, market, or main road to jump close, then drag the map to your shop.
            </Text>

            {searchNote ? (
              <Text style={[styles.searchNoteText, { color: '#D97706' }]}>
                {searchNote}
              </Text>
            ) : null}

            {predictions.length > 0 ? (
              <ScrollView
                style={[
                  styles.predictionsScroll,
                  { backgroundColor: t.surface, borderColor: t.border },
                ]}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled>
                {predictions.map((p, idx) => (
                  <TouchableOpacity
                    key={`${p.place_id || 'place'}-${idx}`}
                    style={[styles.predItem, { borderBottomColor: t.border }]}
                    onPress={() => handleSelectPrediction(p)}>
                    <Ionicons name="location" size={16} color={t.gold} />
                    <View style={styles.predTextWrap}>
                      <Text style={[styles.predMain, { color: t.textWhite }]} numberOfLines={1}>
                        {p.main_text}
                      </Text>
                      {p.secondary_text ? (
                        <Text style={[styles.predSub, { color: t.textMuted }]} numberOfLines={1}>
                          {p.secondary_text}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : null}
          </View>

          {/* Map Area */}
          <View style={styles.mapFlexArea}>
            <WebView
              ref={modalWebRef}
              source={{ html: modalHtml }}
              style={styles.modalWebView}
              javaScriptEnabled
              androidLayerType="hardware"
              originWhitelist={['*']}
              onMessage={event => {
                try {
                  const payload = JSON.parse(event.nativeEvent.data);
                  if (payload?.type === 'move') {
                    setDraftLat(payload.lat);
                    setDraftLng(payload.lng);
                  }
                } catch (_e) {}
              }}
            />

            {/* Centered Fixed Pin Overlay */}
            <View style={styles.centerPinOverlay} pointerEvents="none">
              <View style={[styles.pinHead, { backgroundColor: t.gold }]}>
                <Ionicons name="storefront" size={16} color="#FFFFFF" />
              </View>
              <View style={[styles.pinStem, { backgroundColor: t.gold }]} />
              <View style={styles.pinShadow} />
            </View>

            {/* Small Floating GPS Target Button */}
            {!modalKeyboardOpen ? (
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={detectingGps}
                onPress={handleJumpToGps}
                style={[
                  styles.gpsFab,
                  {
                    backgroundColor: t.surface,
                    borderColor: t.border,
                  },
                ]}>
                {detectingGps ? (
                  <ActivityIndicator size="small" color={t.gold} />
                ) : (
                  <Ionicons name="locate" size={22} color={t.gold} />
                )}
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Bottom Confirm Bar (hidden while typing in search so nothing clips) */}
          {!modalKeyboardOpen ? (
            <View
              style={[
                styles.bottomSheet,
                {
                  backgroundColor: t.surface,
                  borderTopColor: t.border,
                  paddingBottom: Math.max(insets.bottom + 12, 20),
                },
              ]}>
              <Text style={[styles.sheetHint, { color: t.textWhite }]}>
                Place the orange pin directly on your shop
              </Text>
              <Text style={[styles.sheetUrgency, { color: t.textSecondary }]}>
                Accuracy matters: customers follow these exact coordinates ({Number(draftLat).toFixed(5)}, {Number(draftLng).toFixed(5)}) to reach your store.
              </Text>
              <CustomButton
                title="Confirm Exact Store Pin"
                icon="checkmark-circle-outline"
                onPress={handleConfirmPin}
              />
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
};

export default StoreAddressPicker;

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
  },
  accuracyBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  accuracyText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  emptyPinBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  emptyPinText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  previewCard: {
    borderWidth: 1.5,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 14,
  },
  previewMapWrap: {
    height: 145,
    width: '100%',
    overflow: 'hidden',
  },
  previewWebView: {
    flex: 1,
    backgroundColor: '#eef2f6',
  },
  previewFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  previewStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  previewTextWrap: {
    flex: 1,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  previewSub: {
    fontSize: 11,
    marginTop: 1,
  },
  openMapPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  openMapText: {
    fontSize: 12,
    fontWeight: '800',
  },
  modalContainer: {
    flex: 1,
  },
  searchHeader: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    zIndex: 30,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 6,
    height: 46,
  },
  closeIconBtn: {
    padding: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 6,
    paddingVertical: 0,
  },
  searchLoader: {
    marginRight: 8,
  },
  searchHelperText: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 6,
  },
  searchNoteText: {
    fontSize: 12,
    marginTop: 6,
  },
  predictionsScroll: {
    marginTop: 8,
    maxHeight: 220,
    borderWidth: 1,
    borderRadius: 12,
  },
  predItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  predTextWrap: {
    flex: 1,
  },
  predMain: {
    fontSize: 13,
    fontWeight: '700',
  },
  predSub: {
    fontSize: 11,
    marginTop: 2,
  },
  mapFlexArea: {
    flex: 1,
    position: 'relative',
  },
  modalWebView: {
    flex: 1,
  },
  centerPinOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -18,
    marginTop: -44,
    width: 36,
    height: 46,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  pinHead: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  pinStem: {
    width: 3,
    height: 10,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  pinShadow: {
    width: 10,
    height: 4,
    borderRadius: 5,
    backgroundColor: 'rgba(0,0,0,0.3)',
    marginTop: 1,
  },
  gpsFab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  bottomSheet: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  sheetHint: {
    fontSize: 14,
    fontWeight: '800',
  },
  sheetUrgency: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
    marginBottom: 12,
  },
});
