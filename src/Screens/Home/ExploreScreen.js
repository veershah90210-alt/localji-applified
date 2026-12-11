import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import CustomHeader from '../../Component/CustomHeader';
import OfferCard from '../../Component/OfferCard';
import BrandOfferCard from '../../Component/BrandOfferCard';
import MerchantCard from '../../Component/MerchantCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';

const ExploreScreen = props => {
  const initialCategory = props?.route?.params?.categoryId || null;
  const initialSort = props?.route?.params?.sort || 'recent';

  const { categories_array, selected_location, theme } = useBasicContext();
  const t = theme || colors;
  const {
    SearchOffers,
    search_results,
    search_loading,
    FetchBrandOffers,
    brand_offers_array,
    FetchMerchantsList,
    merchants_list_array,
    merchants_list_loading,
  } = useOfferContext();

  const [query, setQuery] = useState('');
  const [merchantQuery, setMerchantQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSort);
  const [minDiscount, setMinDiscount] = useState(null);
  const [tabMode, setTabMode] = useState('local'); // 'local' | 'brands'
  const [refreshing, setRefreshing] = useState(false);
  const [sheetMode, setSheetMode] = useState(null); // 'filter' | 'sort' | null

  useEffect(() => {
    if (props?.route?.params?.categoryId !== undefined) {
      setSelectedCategory(props.route.params.categoryId);
      setTabMode('local');
    }
    if (props?.route?.params?.sort !== undefined) {
      setSortBy(props.route.params.sort);
      setTabMode('local');
    }
  }, [props?.route?.params?.categoryId, props?.route?.params?.sort]);

  const activeCity =
    selected_location?.city && selected_location.city !== 'Nearby (GPS)'
      ? selected_location.city
      : undefined;

  const runSearch = useCallback(async () => {
    await SearchOffers(
      {
        q: query.trim(),
        category_id: selectedCategory || undefined,
        city: activeCity,
        sort: sortBy,
        min_discount: minDiscount || undefined,
        max_distance_km: selected_location?.mode === 'gps' ? 50 : undefined,
        lat: selected_location?.latitude,
        lng: selected_location?.longitude,
      },
      props,
    );
  }, [query, selectedCategory, activeCity, sortBy, minDiscount, selected_location]);

  const runMerchantSearch = useCallback(async () => {
    await FetchMerchantsList({
      q: merchantQuery.trim(),
      city: activeCity,
      lat: selected_location?.latitude,
      lng: selected_location?.longitude,
    });
  }, [merchantQuery, activeCity, selected_location]);

  useFocusEffect(
    useCallback(() => {
      if (tabMode === 'local') {
        runSearch();
      } else if (tabMode === 'merchants') {
        runMerchantSearch();
      } else {
        FetchBrandOffers();
      }
    }, [tabMode, runSearch, runMerchantSearch]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    if (tabMode === 'local') {
      await runSearch();
    } else if (tabMode === 'merchants') {
      await runMerchantSearch();
    } else {
      await FetchBrandOffers();
    }
    setRefreshing(false);
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />
      <CustomHeader title="Explore Deals" subtitle="DISCOVER & FILTER" />

      {/* Offers vs Merchants vs Brand Offers Switch */}
      <View style={[styles.tabRow, { backgroundColor: t.surface, borderColor: t.border }]}>
        <TouchableOpacity
          style={[styles.tabPill, tabMode === 'local' && { backgroundColor: t.gold }]}
          onPress={() => setTabMode('local')}>
          <Text
            style={[
              styles.tabText,
              { color: tabMode === 'local' ? (t.onGold || '#101114') : t.textMuted },
            ]}>
            Offers
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabPill, tabMode === 'merchants' && { backgroundColor: t.gold }]}
          onPress={() => setTabMode('merchants')}>
          <Text
            style={[
              styles.tabText,
              { color: tabMode === 'merchants' ? (t.onGold || '#101114') : t.textMuted },
            ]}>
            Merchants
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabPill, tabMode === 'brands' && { backgroundColor: t.gold }]}
          onPress={() => setTabMode('brands')}>
          <Text
            style={[
              styles.tabText,
              { color: tabMode === 'brands' ? (t.onGold || '#101114') : t.textMuted },
            ]}>
            Brands
          </Text>
        </TouchableOpacity>
      </View>

      {tabMode === 'local' ? (
        <>
          <View style={[styles.searchBox, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Ionicons name="search" size={18} color={t.gold} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={runSearch}
              placeholder="Search offers, merchants, categories..."
              placeholderTextColor={t.textMuted}
              style={[styles.searchInput, { color: t.textWhite }]}
              returnKeyType="search"
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={t.textMuted} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[
                styles.barActionBtn,
                { borderColor: t.border, backgroundColor: t.background },
                (selectedCategory || minDiscount) && { borderColor: t.gold, backgroundColor: t.goldFaint },
              ]}
              onPress={() => setSheetMode('filter')}>
              <Ionicons
                name="options-outline"
                size={16}
                color={selectedCategory || minDiscount ? t.gold : t.textSecondary}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.barActionBtn,
                { borderColor: t.border, backgroundColor: t.background },
                sortBy !== 'recent' && { borderColor: t.gold, backgroundColor: t.goldFaint },
              ]}
              onPress={() => setSheetMode('sort')}>
              <Ionicons
                name="swap-vertical-outline"
                size={16}
                color={sortBy !== 'recent' ? t.gold : t.textSecondary}
              />
            </TouchableOpacity>
          </View>

          {search_loading && !refreshing ? (
            <Loader />
          ) : (
            <FlatList
              data={search_results}
              keyExtractor={item => String(item.id)}
              bounces
              overScrollMode="always"
              decelerationRate="normal"
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={[colors.gold]}
                  tintColor={colors.gold}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon="search-outline"
                  title="No Matching Deals"
                  subtitle="Try adjusting your search or filter options."
                />
              }
              renderItem={({ item }) => (
                <OfferCard
                  item={item}
                  onPress={offer =>
                    props.navigation.navigate('OfferDetailsScreen', {
                      offerId: offer.id,
                      offer,
                    })
                  }
                />
              )}
            />
          )}
        </>
      ) : tabMode === 'merchants' ? (
        <>
          <View style={[styles.searchBox, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Ionicons name="search" size={18} color={t.gold} />
            <TextInput
              value={merchantQuery}
              onChangeText={setMerchantQuery}
              onSubmitEditing={runMerchantSearch}
              placeholder="Search merchants by name, category, area..."
              placeholderTextColor={t.textMuted}
              style={[styles.searchInput, { color: t.textWhite }]}
              returnKeyType="search"
            />
            {merchantQuery ? (
              <TouchableOpacity onPress={() => setMerchantQuery('')}>
                <Ionicons name="close-circle" size={18} color={t.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
          {merchants_list_loading && !refreshing ? (
            <Loader />
          ) : (
            <FlatList
              data={merchants_list_array}
              keyExtractor={item => `m-${item.id}`}
              bounces
              overScrollMode="always"
              decelerationRate="normal"
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={[t.gold]}
                  tintColor={t.gold}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon="storefront-outline"
                  title="No Merchants Found"
                  subtitle={
                    merchantQuery.trim()
                      ? 'No merchants matched your search.'
                      : 'Approved local merchants will appear here.'
                  }
                />
              }
              renderItem={({ item }) => (
                <MerchantCard
                  item={item}
                  onPress={m =>
                    props.navigation.navigate('MerchantProfileScreen', { merchantId: m.id })
                  }
                />
              )}
            />
          )}
        </>
      ) : (
        <FlatList
          data={brand_offers_array}
          keyExtractor={item => String(item.id)}
          bounces
          overScrollMode="always"
          decelerationRate="normal"
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[t.gold]}
              tintColor={t.gold}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="globe-outline"
              title="No Brand Offers Available"
              subtitle="Official brand offers will appear here."
            />
          }
          renderItem={({ item }) => (
            <BrandOfferCard
              item={item}
              onPress={brandOffer =>
                props.navigation.navigate('BrandOfferDetailsScreen', { brandOffer })
              }
            />
          )}
        />
      )}

      {/* Filter / Sort Modal Sheet */}
      <Modal visible={Boolean(sheetMode)} transparent animationType="fade">
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.sheetOverlay, { backgroundColor: t.overlay }]}
          onPress={() => setSheetMode(null)}>
          <TouchableOpacity
            activeOpacity={1}
            style={[styles.sheetCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: t.textWhite }]}>
                {sheetMode === 'filter' ? 'Filter Deals' : 'Sort Deals By'}
              </Text>
              <TouchableOpacity onPress={() => setSheetMode(null)}>
                <Ionicons name="close" size={22} color={t.textMuted} />
              </TouchableOpacity>
            </View>

            {sheetMode === 'filter' ? (
              <>
                <Text style={[styles.sheetLabel, { color: t.gold }]}>CATEGORY</Text>
                <View style={styles.sheetChips}>
                  <TouchableOpacity
                    style={[
                      styles.filterPill,
                      { backgroundColor: t.background, borderColor: t.border },
                      !selectedCategory && { backgroundColor: t.gold, borderColor: t.gold },
                    ]}
                    onPress={() => {
                      setSelectedCategory(null);
                      setSheetMode(null);
                    }}>
                    <Text
                      style={[
                        styles.filterText,
                        { color: t.textSecondary },
                        !selectedCategory && { color: t.onGold || '#101114', fontWeight: '800' },
                      ]}>
                      All Categories
                    </Text>
                  </TouchableOpacity>
                  {(categories_array || []).map(cat => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.filterPill,
                        { backgroundColor: t.background, borderColor: t.border },
                        selectedCategory === cat.id && { backgroundColor: t.gold, borderColor: t.gold },
                      ]}
                      onPress={() => {
                        setSelectedCategory(selectedCategory === cat.id ? null : cat.id);
                        setSheetMode(null);
                      }}>
                      <Text
                        style={[
                          styles.filterText,
                          { color: t.textSecondary },
                          selectedCategory === cat.id && {
                            color: t.onGold || '#101114',
                            fontWeight: '800',
                          },
                        ]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.sheetLabel, { color: t.gold, marginTop: 14 }]}>MINIMUM DISCOUNT</Text>
                <View style={styles.sheetChips}>
                  <TouchableOpacity
                    style={[
                      styles.filterPill,
                      { backgroundColor: t.background, borderColor: t.border },
                      minDiscount === 20 && { backgroundColor: t.gold, borderColor: t.gold },
                    ]}
                    onPress={() => {
                      setMinDiscount(minDiscount === 20 ? null : 20);
                      setSheetMode(null);
                    }}>
                    <Text
                      style={[
                        styles.filterText,
                        { color: t.textSecondary },
                        minDiscount === 20 && { color: t.onGold || '#101114', fontWeight: '800' },
                      ]}>
                      20%+ Off Only
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.sheetChips}>
                {[
                  { key: 'recent', label: 'Newest First' },
                  { key: 'distance', label: 'Nearest to Me' },
                  { key: 'discount', label: 'Highest Discount %' },
                  { key: 'popular', label: 'Most Popular' },
                ].map(s => (
                  <TouchableOpacity
                    key={s.key}
                    style={[
                      styles.filterPill,
                      { backgroundColor: t.background, borderColor: t.border },
                      sortBy === s.key && { backgroundColor: t.gold, borderColor: t.gold },
                    ]}
                    onPress={() => {
                      setSortBy(s.key);
                      setSheetMode(null);
                    }}>
                    <Text
                      style={[
                        styles.filterText,
                        { color: t.textSecondary },
                        sortBy === s.key && { color: t.onGold || '#101114', fontWeight: '800' },
                      ]}>
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </LinearGradient>
  );
};

export default ExploreScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: colors.gold,
  },
  tabText: {
    color: colors.textMuted,
    fontWeight: '700',
    fontSize: 13,
  },
  tabTextActive: {
    color: colors.themecolor,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  searchInput: {
    flex: 1,
    color: colors.white,
    fontSize: 14,
    marginLeft: 10,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  filterPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  filterText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.themecolor,
    fontWeight: '800',
  },
  barActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 28,
    borderTopWidth: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  sheetLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  sheetChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  listContent: {
    paddingBottom: 100,
    flexGrow: 1,
  },
});
