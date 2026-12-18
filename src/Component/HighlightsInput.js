import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../context/basic_context';
import { useKeyboardAware } from './KeyboardAwareContainer';
import colors from '../Utils/colors';

const MAX_HIGHLIGHTS = 8;

const PLACEHOLDERS = [
  'e.g. Outdoor seating',
  'e.g. Free Wi-Fi',
  'e.g. Pet-friendly',
  'e.g. Valet parking',
  'e.g. Live music',
  'e.g. Wheelchair accessible',
  'e.g. Family dining',
  'e.g. Takeaway available',
];

const parseHighlights = str => {
  const parts = String(str || '')
    .split('•')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, MAX_HIGHLIGHTS);
  return parts.length > 0 ? parts : [''];
};

const serializeHighlights = rows =>
  rows
    .map(s => String(s || '').replace(/•/g, '').trim())
    .filter(Boolean)
    .slice(0, MAX_HIGHLIGHTS)
    .join(' • ');

const HighlightsInput = ({
  label = 'Highlights & Amenities (Optional)',
  value = '',
  onChange,
  editable = true,
  maxTags = MAX_HIGHLIGHTS,
}) => {
  const { theme } = useBasicContext();
  const t = theme || colors;
  const keyboardAware = useKeyboardAware();
  const wrapperRef = useRef(null);

  const [rows, setRows] = useState(() => parseHighlights(value));
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const lastEmittedRef = useRef(serializeHighlights(parseHighlights(value)));

  useEffect(() => {
    const incoming = serializeHighlights(parseHighlights(value));
    if (incoming !== lastEmittedRef.current) {
      lastEmittedRef.current = incoming;
      setRows(parseHighlights(value));
    }
  }, [value]);

  const commit = nextRows => {
    const capped = nextRows.slice(0, maxTags);
    setRows(capped);
    const serialized = serializeHighlights(capped);
    lastEmittedRef.current = serialized;
    onChange?.(serialized);
  };

  const handleRowChange = (idx, text) => {
    const cleaned = text.replace(/•/g, '');
    const next = rows.map((item, i) => (i === idx ? cleaned : item));
    commit(next);
  };

  const handleAddRow = () => {
    if (!editable || rows.length >= maxTags) return;
    setRows(prev => [...prev, '']);
  };

  const handleRemoveRow = idx => {
    if (!editable) return;
    if (rows.length <= 1) {
      commit(['']);
      return;
    }
    const next = rows.filter((_, i) => i !== idx);
    commit(next);
  };

  const activeCount = rows.filter(r => r.trim().length > 0).length;

  return (
    <View ref={wrapperRef} collapsable={false} style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: t.gold }]}>{label}</Text>
        <Text style={[styles.counter, { color: t.textMuted }]}>
          {activeCount}/{maxTags}
        </Text>
      </View>

      {rows.map((item, idx) => {
        const isFocused = focusedIndex === idx;
        return (
          <View key={`highlight-${idx}`} style={styles.row}>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: t.surfaceLight, borderColor: t.border },
                isFocused && { borderColor: t.gold, borderWidth: 1.5, backgroundColor: t.surface },
                !editable && styles.disabledBox,
              ]}>
              <Ionicons
                name="sparkles-outline"
                size={16}
                color={isFocused ? t.gold : t.textMuted}
                style={styles.leftIcon}
              />
              <TextInput
                value={item}
                onChangeText={text => handleRowChange(idx, text)}
                placeholder={PLACEHOLDERS[idx % PLACEHOLDERS.length]}
                placeholderTextColor={t.textMuted}
                editable={editable}
                maxLength={50}
                onFocus={() => {
                  setFocusedIndex(idx);
                  keyboardAware?.registerFocusedInput?.(wrapperRef.current);
                }}
                onBlur={() => setFocusedIndex(-1)}
                style={[styles.input, { color: t.textWhite }]}
              />
            </View>
            {editable && (rows.length > 1 || item.length > 0) ? (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleRemoveRow(idx)}
                style={[
                  styles.removeBtn,
                  { backgroundColor: t.surfaceLight, borderColor: t.border },
                ]}>
                <Ionicons name="close" size={16} color={t.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        );
      })}

      {editable && rows.length < maxTags ? (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleAddRow}
          style={[
            styles.addBtn,
            { backgroundColor: t.goldFaint, borderColor: t.gold },
          ]}>
          <Ionicons name="add" size={17} color={t.gold} />
          <Text style={[styles.addBtnText, { color: t.gold }]}>
            Add Highlight ({rows.length}/{maxTags})
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export default HighlightsInput;

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  counter: {
    fontSize: 11,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  disabledBox: {
    opacity: 0.6,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 11,
  },
  removeBtn: {
    width: 40,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 2,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
