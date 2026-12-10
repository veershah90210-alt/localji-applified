import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ScrollView,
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
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSort);
  const [minDiscount, setMinDiscount] = useState(null);
  const [tabMode, setTabMode] = useState('local'); // 'local' | 'brands'
  const [refreshing, setRefreshing] = useState(false);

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

  useFocusEffect(
    useCallback(() => {
      if (tabMode === 'local') {
        runSearch();
      } else if (tabMode === 'merchants') {
        FetchMerchantsList({
          q: query.trim(),
          city: activeCity,
          lat: selected_location?.latitude,
          lng: selected_location?.longitude,
        });
      } else {
        FetchBrandOffers();
      }
    }, [tabMode, runSearch]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    if (tabMode === 'local') {
      await runSearch();
    } else if (tabMode === 'merchants') {
      await FetchMerchantsList({
        q: query.trim(),
        city: activeCity,
        lat: selected_location?.latitude,
        lng: selected_location?.longitude,
      });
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
          <Text style={[styles.tabText, { color: tabMode === 'local' ? t.white : t.textMuted }]}>
            Offers
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabPill, tabMode === 'merchants' && { backgroundColor: t.gold }]}
          onPress={() => setTabMode('merchants')}>
          <Text style={[styles.tabText, { color: tabMode === 'merchants' ? t.white : t.textMuted }]}>
            Merchants
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabPill, tabMode === 'brands' && { backgroundColor: t.gold }]}
          onPress={() => setTabMode('brands')}>
          <Text style={[styles.tabText, { color: tabMode === 'brands' ? t.white : t.textMuted }]}>
            Brands
          </Text>
        </TouchableOpacity>
      </View>

      {tabMode === 'local' ? (
        <>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.gold} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={runSearch}
              placeholder="Search offers, merchants, categories..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Filter Pills */}
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}>
              <TouchableOpacity
                style={[styles.filterPill, !selectedCategory && styles.filterActive]}
                onPress={() => setSelectedCategory(null)}>
                <Text
                  style={[
                    styles.filterText,
                    !selectedCategory && styles.filterTextActive,
                  ]}>
                  All Categories
                </Text>
              </TouchableOpacity>
              {(categories_array || []).map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.filterPill,
                    selectedCategory === cat.id && styles.filterActive,
                  ]}
                  onPress={() =>
                    setSelectedCategory(selectedCategory === cat.id ? null : cat.id)
                  }>
                  <Text
                    style={[
                      styles.filterText,
                      selectedCategory === cat.id && styles.filterTextActive,
                    ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}>
              {[
                { key: 'recent', label: 'Newest' },
                { key: 'distance', label: 'Nearest' },
                { key: 'discount', label: 'Highest %' },
                { key: 'popular', label: 'Popular' },
              ].map(s => (
                <TouchableOpacity
                  key={s.key}
                  style={[styles.filterPill, sortBy === s.key && styles.filterActive]}
                  onPress={() => setSortBy(s.key)}>
                  <Text
                    style={[
                      styles.filterText,
                      sortBy === s.key && styles.filterTextActive,
                    ]}>
                    Sort: {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[styles.filterPill, minDiscount === 20 && styles.filterActive]}
                onPress={() => setMinDiscount(minDiscount === 20 ? null : 20)}>
                <Text
                  style={[
                    styles.filterText,
                    minDiscount === 20 && styles.filterTextActive,
                  ]}>
                  20%+ Off
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {search_loading && !refreshing ? (
            <Loader />
          ) : tabMode === 'merchants' ? (
        merchants_list_loading && !refreshing ? (
          <Loader />
        ) : (
          <FlatList
            data={merchants_list_array}
            keyExtractor={item => `m-${item.id}`}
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
                subtitle="Approved local merchants will appear here."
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
        )
      ) : (
            <FlatList
              data={search_results}
              keyExtractor={item => String(item.id)}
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
        merchants_list_loading && !refreshing ? (
          <Loader />
        ) : (
          <FlatList
            data={merchants_list_array}
            keyExtractor={item => `m-${item.id}`}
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
                subtitle="Approved local merchants will appear here."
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
        )
      ) : (
        <FlatList
          data={brand_offers_array}
          keyExtractor={item => String(item.id)}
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
  listContent: {
    paddingBottom: 100,
    flexGrow: 1,
  },
});
