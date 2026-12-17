import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  Keyboard,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import { triggerSelectionHaptic } from '../Utils/haptics';
import colors from '../Utils/colors';

/**
 * Full-screen searchable City Picker field that avoids floating dropdown
 * keyboard glitches inside ScrollView/KeyboardAvoidingView forms.
 */
const CityPickerField = ({
  label = 'CITY *',
  value = '',
  placeholder = 'Select your city...',
  disabled = false,
  onSelect,
}) => {
  const { cities_array, cities_loading, FetchCities, theme } = useBasicContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;

  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const searchTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const openModal = () => {
    if (disabled) return;
    triggerSelectionHaptic();
    Keyboard.dismiss();
    setQuery('');
    if (!cities_array || cities_array.length === 0) {
      FetchCities('');
    }
    setVisible(true);
  };

  const closeModal = () => {
    Keyboard.dismiss();
    setVisible(false);
  };

  const handleQueryChange = text => {
    setQuery(text);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    const trimmed = String(text || '').trim();
    searchTimerRef.current = setTimeout(() => {
      FetchCities(trimmed);
    }, 220);
  };

  const filteredCities = useMemo(() => {
    const list = Array.isArray(cities_array) ? cities_array : [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      c =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.state || '').toLowerCase().includes(q),
    );
  }, [cities_array, query]);

  const handlePick = cityObj => {
    triggerSelectionHaptic();
    Keyboard.dismiss();
    setVisible(false);
    if (onSelect) {
      onSelect(cityObj);
    }
  };

  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: t.gold }]}>{label}</Text> : null}
      <TouchableOpacity
        activeOpacity={0.8}
        disabled={disabled}
        onPress={openModal}
        style={[
          styles.fieldBtn,
          { backgroundColor: t.background, borderColor: t.border },
        ]}>
        <Ionicons
          name="business-outline"
          size={17}
          color={value ? t.gold : t.textMuted}
        />
        <Text
          numberOfLines={1}
          style={[
            styles.fieldText,
            { color: value ? t.textWhite : t.textMuted },
          ]}>
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={t.textMuted} />
      </TouchableOpacity>

      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={closeModal}>
        <View
          style={[
            styles.modalRoot,
            {
              backgroundColor: t.background,
              paddingTop: Math.max(insets.top, 12),
            },
          ]}>
          {/* Fixed Header */}
          <View style={[styles.modalHeader, { borderBottomColor: t.border }]}>
            <TouchableOpacity onPress={closeModal} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={t.textWhite} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>
              Select City
            </Text>
          </View>

          {/* Pinned Search Bar */}
          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBox,
                { backgroundColor: t.surface, borderColor: t.border },
              ]}>
              <Ionicons name="search-outline" size={18} color={t.textMuted} />
              <TextInput
                value={query}
                onChangeText={handleQueryChange}
                placeholder="Search Indian city..."
                placeholderTextColor={t.textMuted}
                style={[styles.searchInput, { color: t.textWhite }]}
                autoCorrect={false}
                returnKeyType="search"
              />
              {cities_loading ? (
                <ActivityIndicator size="small" color={t.gold} />
              ) : query.length > 0 ? (
                <TouchableOpacity onPress={() => handleQueryChange('')}>
                  <Ionicons name="close-circle" size={18} color={t.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {/* Scrollable List that handles taps even while keyboard is open */}
          <FlatList
            data={filteredCities}
            keyExtractor={(item, index) => `${item.id || item.name}-${index}`}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 20, 32) }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={[styles.emptyText, { color: t.textMuted }]}>
                  {cities_loading
                    ? 'Searching cities...'
                    : 'No matching cities found. Try another spelling.'}
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const selected =
                value &&
                String(item.name || '').toLowerCase() === String(value).toLowerCase();
              const subtitle =
                item.state && item.state !== 'India' ? item.state : '';
              return (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handlePick(item)}
                  style={[
                    styles.cityRow,
                    {
                      borderBottomColor: t.border,
                      backgroundColor: selected ? t.goldFaint : 'transparent',
                    },
                  ]}>
                  <Ionicons
                    name={selected ? 'checkmark-circle' : 'location-outline'}
                    size={18}
                    color={selected ? t.gold : t.textMuted}
                  />
                  <View style={styles.cityTextWrap}>
                    <Text style={[styles.cityName, { color: t.textWhite }]}>
                      {item.name}
                    </Text>
                    {subtitle ? (
                      <Text style={[styles.cityState, { color: t.textMuted }]}>
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
};

export default CityPickerField;

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 14,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 6,
  },
  fieldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
  },
  fieldText: {
    flex: 1,
    fontSize: 14,
  },
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cityTextWrap: {
    flex: 1,
  },
  cityName: {
    fontSize: 15,
    fontWeight: '600',
  },
  cityState: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyWrap: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
});
