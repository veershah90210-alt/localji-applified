import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import CustomInput from './CustomInput';
import { useBasicContext } from '../context/basic_context';
import colors from '../Utils/colors';
import { ACCEPT_HEADER, BASE_URL } from '../Utils/baseUrl';

/**
 * Reusable store address picker supporting Google Maps Places lookup
 * with a fallback to nearby landmark + manual address entry.
 */
const StoreAddressPicker = ({
  address = '',
  landmark = '',
  city = '',
  latitude = null,
  longitude = null,
  googlePlaceId = '',
  addressSource = 'openstreetmap',
  disabled = false,
  onChange,
}) => {
  const { theme } = useBasicContext();
  const t = theme || colors;

  const [mode, setMode] = useState(
    addressSource === 'manual' && !googlePlaceId && landmark ? 'manual' : 'openstreetmap',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [geocodingManual, setGeocodingManual] = useState(false);
  const [mapsConfigured, setMapsConfigured] = useState(true);
  const [statusNote, setStatusNote] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    setPredictions([]);
    setSearchQuery('');
    setStatusNote('');
  }, [city]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const emit = patch => {
    if (!onChange) return;
    onChange({
      address,
      landmark,
      city,
      latitude,
      longitude,
      google_place_id: googlePlaceId,
      address_source: mode,
      ...patch,
    });
  };

  const handleSearchChange = text => {
    setSearchQuery(text);
    setStatusNote('');
    if (timerRef.current) clearTimeout(timerRef.current);
    const trimmed = text.trim();
    if (!city) {
      setPredictions([]);
      if (trimmed.length >= 2) {
        setStatusNote('Please select a city above first.');
      }
      return;
    }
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
        const configured = res.data?.configured !== false;
        setMapsConfigured(configured);
        setPredictions(Array.isArray(res.data?.data) ? res.data.data : []);
        if (!configured) {
          setStatusNote(
            res.data?.message ||
              'Map search unavailable. Switch to manual landmark & address below.',
          );
        } else if (res.data?.message) {
          setStatusNote(res.data.message);
        }
      } catch (_err) {
        setPredictions([]);
        setStatusNote('Could not reach OpenStreetMap search. You can enter address manually below.');
      } finally {
        setSearching(false);
      }
    }, 350);
  };

  const handleSelectPrediction = async pred => {
    setPredictions([]);
    setSearchQuery(pred.main_text || pred.description);
    if (pred.latitude !== null && pred.latitude !== undefined && pred.longitude !== null && pred.longitude !== undefined) {
      emit({
        address: pred.address || pred.description,
        city: pred.city || city,
        latitude: pred.latitude,
        longitude: pred.longitude,
        google_place_id: pred.place_id || '',
        address_source: 'openstreetmap',
      });
      setStatusNote('');
      return;
    }
    setLoadingDetails(true);
    try {
      const res = await axios.get(`${BASE_URL}places/details`, {
        headers: { Accept: ACCEPT_HEADER },
        params: { place_id: pred.place_id },
      });
      const d = res.data?.data;
      if (d) {
        emit({
          address: d.address || pred.description,
          city: d.city || city,
          latitude: d.latitude,
          longitude: d.longitude,
          google_place_id: d.place_id || pred.place_id,
          address_source: 'openstreetmap',
        });
        setStatusNote('');
      }
    } catch (_err) {
      setStatusNote('Failed to fetch store coordinates from OpenStreetMap.');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleGeocodeManual = async () => {
    const query = [landmark, address, city].filter(Boolean).join(', ').trim();
    if (!query) {
      setStatusNote('Enter a nearby landmark and city first.');
      return;
    }
    setGeocodingManual(true);
    setStatusNote('');
    try {
      let res = await axios.get(`${BASE_URL}places/geocode`, {
        headers: { Accept: ACCEPT_HEADER },
        params: { address: query },
      });
      let d = res.data?.data;
      if (!d && landmark && city) {
        res = await axios.get(`${BASE_URL}places/geocode`, {
          headers: { Accept: ACCEPT_HEADER },
          params: { address: `${landmark}, ${city}` },
        });
        d = res.data?.data;
      }
      if (d?.latitude && d?.longitude) {
        emit({
          latitude: d.latitude,
          longitude: d.longitude,
          address_source: 'manual',
        });
        setStatusNote('');
      } else {
        setStatusNote('Could not find coordinates for that landmark. Try a well-known nearby road or chowk.');
      }
    } catch (_err) {
      setStatusNote('Failed to look up coordinates on OpenStreetMap.');
    } finally {
      setGeocodingManual(false);
    }
  };

  const switchMode = nextMode => {
    setMode(nextMode);
    setPredictions([]);
    setStatusNote('');
    emit({
      address_source: nextMode,
      ...(nextMode === 'manual' ? { google_place_id: '' } : {}),
    });
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: t.textWhite }]}>
          Store Location & Address *
        </Text>
        <TouchableOpacity
          disabled={disabled}
          onPress={() => switchMode(mode === 'openstreetmap' ? 'manual' : 'openstreetmap')}>
          <Text style={[styles.switchLink, { color: t.gold }]}>
            {mode === 'openstreetmap'
              ? 'Not on OpenStreetMap?'
              : 'Search OpenStreetMap instead'}
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'openstreetmap' ? (
        <View>
          <CustomInput
            label={city ? `Search Store / Landmark in ${city}` : 'Search Store on OpenStreetMap'}
            placeholder={
              city
                ? `Type store or street in ${city}...`
                : 'Select a city above first...'
            }
            value={searchQuery}
            onChangeText={handleSearchChange}
            icon="map-outline"
            editable={!disabled && Boolean(city)}
          />

          {searching || loadingDetails ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={t.gold} />
              <Text style={[styles.helperText, { color: t.textMuted }]}>
                {loadingDetails ? 'Fetching coordinates...' : 'Searching OpenStreetMap...'}
              </Text>
            </View>
          ) : null}

          {predictions.length > 0 ? (
            <View
              style={[
                styles.dropdown,
                { backgroundColor: t.surface, borderColor: t.border },
              ]}>
              {predictions.map(p => (
                <TouchableOpacity
                  key={p.place_id}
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
            </View>
          ) : null}

          {statusNote ? (
            <Text style={[styles.noteText, { color: mapsConfigured ? t.textMuted : '#D97706' }]}>
              {statusNote}
            </Text>
          ) : null}

          {address ? (
            <View
              style={[
                styles.selectedBox,
                { backgroundColor: t.goldFaint, borderColor: t.border },
              ]}>
              <View style={styles.selectedHeader}>
                <Ionicons
                  name={googlePlaceId ? 'checkmark-circle' : 'location-outline'}
                  size={16}
                  color={t.gold}
                />
                <Text style={[styles.selectedBadge, { color: t.gold }]}>
                  {googlePlaceId ? 'Selected from OpenStreetMap' : 'Current Store Address'}
                </Text>
              </View>
              <Text style={[styles.selectedAddr, { color: t.textWhite }]}>{address}</Text>
              {city ? (
                <Text style={[styles.selectedMeta, { color: t.textMuted }]}>
                  City: {city}
                  {latitude && longitude
                    ? ` • (${Number(latitude).toFixed(4)}, ${Number(longitude).toFixed(4)})`
                    : ''}
                </Text>
              ) : null}
            </View>
          ) : null}

          <TouchableOpacity
            disabled={disabled}
            style={styles.manualFallbackBtn}
            onPress={() => switchMode('manual')}>
            <Ionicons name="create-outline" size={14} color={t.textMuted} />
            <Text style={[styles.manualFallbackText, { color: t.textMuted }]}>
              Store not listed on OpenStreetMap? Add nearby landmark & enter manually
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          <View
            style={[
              styles.manualBanner,
              { backgroundColor: t.goldFaint, borderColor: t.border },
            ]}>
            <Ionicons name="navigate-outline" size={15} color={t.gold} />
            <Text style={[styles.manualBannerText, { color: t.textSecondary }]}>
              Enter a nearby landmark so customers can find your store easily.
            </Text>
          </View>

          <CustomInput
            label="Nearby Landmark *"
            placeholder="e.g., Opposite Metro Gate 2, Near Phoenix Mall"
            value={landmark}
            onChangeText={val => emit({ landmark: val, address_source: 'manual' })}
            icon="flag-outline"
            editable={!disabled}
          />
          <CustomInput
            label="Full Store Address *"
            placeholder="Shop No, Building, Street, Area"
            value={address}
            onChangeText={val => emit({ address: val, address_source: 'manual' })}
            icon="location-outline"
            editable={!disabled}
          />
          <TouchableOpacity
            disabled={disabled || geocodingManual}
            style={[styles.geocodeBtn, { borderColor: t.gold, backgroundColor: t.goldFaint }]}
            onPress={handleGeocodeManual}>
            {geocodingManual ? (
              <ActivityIndicator size="small" color={t.gold} />
            ) : (
              <Ionicons name="locate-outline" size={16} color={t.gold} />
            )}
            <Text style={[styles.geocodeBtnText, { color: t.gold }]}>
              {latitude && longitude
                ? `Location Pinned (${Number(latitude).toFixed(4)}, ${Number(longitude).toFixed(4)}) — Tap to Update`
                : 'Pin Location from Landmark'}
            </Text>
          </TouchableOpacity>
          {statusNote ? (
            <Text style={[styles.noteText, { color: '#D97706' }]}>{statusNote}</Text>
          ) : null}
        </View>
      )}
    </View>
  );
};

export default StoreAddressPicker;

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
  },
  dropdown: {
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 10,
    overflow: 'hidden',
  },
  predItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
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
  noteText: {
    fontSize: 12,
    marginBottom: 8,
  },
  selectedBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  selectedBadge: {
    fontSize: 11,
    fontWeight: '800',
  },
  selectedAddr: {
    fontSize: 13,
    fontWeight: '600',
  },
  selectedMeta: {
    fontSize: 11,
    marginTop: 4,
  },
  manualFallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  manualFallbackText: {
    fontSize: 12,
    textDecorationLine: 'underline',
    flexShrink: 1,
  },
  manualBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  manualBannerText: {
    fontSize: 12,
    flex: 1,
  },
  geocodeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  geocodeBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
