import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useBasicContext } from '../../context/basic_context';
import { useLoginContext } from '../../context/login_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import Loader from '../../Component/Loader';
import LocaljiIcon, { getCategorySvgIconName } from '../../Component/LocaljiIcon';
import colors from '../../Utils/colors';
import { fonts } from '../../Utils/typography';

const OnboardingInterestsScreen = props => {
  const { FetchCategories, categories_array, categories_loading, theme } = useBasicContext();
  const { user_info, UpdateInterests, interests_loading } = useLoginContext();
  const t = theme || colors;
  const isFromProfile = props?.route?.params?.fromProfile;

  const [selectedIds, setSelectedIds] = useState(
    (user_info?.interests || []).map(i => i.id || i),
  );

  useEffect(() => {
    FetchCategories();
  }, []);

  const toggleCategory = id => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id],
    );
  };

  const handleSave = () => {
    UpdateInterests(selectedIds, props, !isFromProfile);
  };

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Your Interests"
        subtitle="PERSONALIZE FEED"
        onBack={isFromProfile ? () => props.navigation.goBack() : null}
      />
      {categories_loading ? (
        <Loader />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={[styles.desc, { color: t.textSecondary }]}>
            Select categories you shop most to prioritize relevant deals near you.
          </Text>
          <View style={styles.grid}>
            {(categories_array || []).map(cat => {
              const active = selectedIds.includes(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.8}
                  style={[
                    styles.chip,
                    { backgroundColor: t.surface, borderColor: t.border },
                    active && { backgroundColor: t.gold, borderColor: t.gold },
                  ]}
                  onPress={() => toggleCategory(cat.id)}>
                  <LocaljiIcon
                    name={getCategorySvgIconName(cat.name)}
                    size={20}
                    inkColor={active ? '#FFFFFF' : undefined}
                    accentColor={active ? '#FFFFFF' : undefined}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      { color: t.textWhite, fontFamily: fonts.heading },
                      active && { color: t.white, fontWeight: '800' },
                    ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <CustomButton
            title={isFromProfile ? 'Save Preferences' : 'Show Deals Near Me'}
            onPress={handleSave}
            loading={interests_loading}
            style={styles.btn}
          />
          {!isFromProfile ? (
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => props.navigation.replace('MainTab')}>
              <Text style={[styles.skipText, { color: t.textMuted }]}>Skip for now</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
};

export default OnboardingInterestsScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  desc: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  chipActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  chipText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  chipTextActive: {
    color: colors.themecolor,
    fontWeight: '800',
  },
  btn: {
    marginTop: 28,
  },
  skipBtn: {
    alignItems: 'center',
    marginTop: 14,
  },
  skipText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
});
