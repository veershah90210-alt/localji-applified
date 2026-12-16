import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Modal,
  RefreshControl,
  Dimensions,
  StatusBar,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import { useTabBarVisibility } from '../../context/tab_bar_context';
import CustomHeader from '../../Component/CustomHeader';
import GlassCard from '../../Component/GlassCard';
import BrandOfferCard from '../../Component/BrandOfferCard';
import Loader from '../../Component/Loader';
import ListSkeleton from '../../Component/ListSkeleton';
import EmptyState from '../../Component/EmptyState';
import SlidingSegmentedTabs from '../../Component/SlidingSegmentedTabs';
import LocaljiIcon, { getCategorySvgIconName } from '../../Component/LocaljiIcon';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import colors from '../../Utils/colors';
import { getOfferImageUri, getMerchantImageUri } from '../../Utils/media';
import { formatCurrency } from '../../Utils/validation';
import { fonts } from '../../Utils/typography';

const { width: SCREEN_W } = Dimensions.get('window');
const GRID_CARD_WIDTH = (SCREEN_W - 44) / 2;

const ScalePressable = ({ children, onPress, style }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      tension: 120,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      tension: 120,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}>
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
};

const OfferGridCard = React.memo(({ item, onPress, t }) => {
  const discountLabel =
    item?.discount_type === 'percentage'
      ? `${item.discount_value}% OFF`
      : item?.discount_value
      ? `${formatCurrency(item.discount_value)} OFF`
      : 'DEAL';

  return (
    <ScalePressable style={styles.gridCol} onPress={() => onPress(item)}>
      <GlassCard style={[styles.gridCard, { backgroundColor: t.surface, borderColor: t.border }]}>
        <View style={[styles.thumbWrap, { backgroundColor: t.surfaceLight }]}>
          <Image
            source={{ uri: getOfferImageUri(item) }}
            style={styles.thumbImg}
            resizeMode="cover"
          />
          <View style={[styles.discountBadge, { backgroundColor: t.gold }]}>
            <Text style={styles.discountBadgeText}>{discountLabel}</Text>
          </View>
          {item?.distance_km !== null && item?.distance_km !== undefined ? (
            <View style={styles.distanceBadge}>
              <LocaljiIcon name="location" size={10} inkColor="#FFFFFF" accentColor="#FFFFFF" />
              <Text style={styles.distanceBadgeText}>{item.distance_km} km</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: t.textWhite }]} numberOfLines={2}>
            {item?.title || 'Local Offer'}
          </Text>
          <Text style={[styles.cardSub, { color: t.textMuted }]} numberOfLines={1}>
            {item?.business_name || 'Local Store'}
          </Text>
          {item?.remaining_coupons !== undefined ? (
            <Text style={[styles.cardLeft, { color: t.success }]} numberOfLines={1}>
              {item.remaining_coupons} left
            </Text>
          ) : null}
        </View>
      </GlassCard>
    </ScalePressable>
  );
});

const MerchantGridCard = React.memo(({ item, onPress, t }) => (
  <ScalePressable style={styles.gridCol} onPress={() => onPress(item)}>
    <GlassCard style={[styles.gridCard, { backgroundColor: t.surface, borderColor: t.border }]}>
      <View style={[styles.thumbWrap, { backgroundColor: t.surfaceLight }]}>
        <Image
          source={{ uri: getMerchantImageUri(item) }}
          style={styles.thumbImg}
          resizeMode="cover"
        />
        <View style={styles.dealsBadge}>
          <Text style={styles.dealsBadgeText}>
            {(() => {
              const count = item?.active_campaigns_count || 0;
              return `${count} ${count === 1 ? 'deal' : 'deals'}`;
            })()}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text style={[styles.cardTitle, { color: t.textWhite }]} numberOfLines={2}>
          {item?.business_name}
        </Text>
        <Text style={[styles.cardSub, { color: t.textMuted }]} numberOfLines={1}>
          {item?.category_name || 'Local Store'} • {item?.city}
        </Text>
        {item?.distance_km !== null && item?.distance_km !== undefined ? (
          <Text style={[styles.cardDist, { color: t.gold }]} numberOfLines={1}>
            {item.distance_km} km away
          </Text>
        ) : (
          <Text style={[styles.cardDist, { color: t.textMuted }]} numberOfLines={1}>
            {item?.city || 'Rajkot'}
          </Text>
        )}
      </View>
    </GlassCard>
  </ScalePressable>
));

const ExploreScreen = props => {
  const initialCategory = props?.route?.params?.categoryId || null;
  const initialSort = props?.route?.params?.sort || 'recent';

  const { categories_array, selected_location, theme } = useBasicContext();
  const { onScrollOffset, onScrollEnd } = useTabBarVisibility();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const {
    SearchOffers,
    search_results,
    search_loading,
    search_loaded,
    FetchBrandOffers,
    brand_offers_array,
    brand_offers_loading,
    brand_offers_loaded,
    FetchMerchantsList,
    merchants_list_array,
    merchants_list_loading,
    merchants_loaded,
  } = useOfferContext();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [merchantQuery, setMerchantQuery] = useState('');
  const [debouncedMerchantQuery, setDebouncedMerchantQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSort);
  const [minDiscount, setMinDiscount] = useState(null);
  const [tabMode, setTabMode] = useState('local'); // 'local' | 'merchants' | 'brands'
  const [refreshing, setRefreshing] = useState(false);
  const [sheetMode, setSheetMode] = useState(null); // 'filter' | 'sort' | null
  const searchInputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMerchantQuery(merchantQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [merchantQuery]);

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

  useEffect(() => {
    const { initialQuery, autoFocusSearch, focusSearchTs } = props?.route?.params || {};
    if (initialQuery !== undefined) {
      setTabMode('local');
      setQuery(initialQuery);
      setDebouncedQuery(initialQuery);
    }
    if (autoFocusSearch) {
      setTabMode('local');
      const focusTimer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 150);
      return () => clearTimeout(focusTimer);
    }
  }, [
    props?.route?.params?.initialQuery,
    props?.route?.params?.autoFocusSearch,
    props?.route?.params?.focusSearchTs,
  ]);

  const activeCity =
    selected_location?.city && selected_location.city !== 'Nearby (GPS)'
      ? selected_location.city
      : undefined;

  const runSearch = useCallback(
    async (force = false, overrideQuery = null) => {
      const q = (overrideQuery !== null ? overrideQuery : debouncedQuery).trim();
      await SearchOffers(
        {
          q,
          category_id: selectedCategory || undefined,
          city: activeCity,
          sort: sortBy,
          min_discount: minDiscount || undefined,
          max_distance_km: selected_location?.mode === 'gps' ? 50 : undefined,
          lat: selected_location?.latitude,
          lng: selected_location?.longitude,
        },
        props,
        force,
      );
    },
    [debouncedQuery, selectedCategory, activeCity, sortBy, minDiscount, selected_location],
  );

  const runMerchantSearch = useCallback(
    async (force = false, overrideQuery = null) => {
      const q = (overrideQuery !== null ? overrideQuery : debouncedMerchantQuery).trim();
      await FetchMerchantsList(
        {
          q,
          city: activeCity,
          lat: selected_location?.latitude,
          lng: selected_location?.longitude,
        },
        force,
      );
    },
    [debouncedMerchantQuery, activeCity, selected_location],
  );

  useFocusEffect(
    useCallback(() => {
      if (tabMode === 'local') {
        runSearch(false);
      } else if (tabMode === 'merchants') {
        runMerchantSearch(false);
      } else {
        FetchBrandOffers(false);
      }
    }, [tabMode, runSearch, runMerchantSearch]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    if (tabMode === 'local') {
      await runSearch(true);
    } else if (tabMode === 'merchants') {
      await runMerchantSearch(true);
    } else {
      await FetchBrandOffers(true);
    }
    setRefreshing(false);
  };

  const spotlightOffer =
    !query.trim() && search_results?.length > 0 ? search_results[0] : null;
  const gridOffers = spotlightOffer ? search_results.slice(1) : search_results || [];

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />

      {/* Offers vs Merchants vs Brands Switch */}
      <SlidingSegmentedTabs
        style={styles.topTabs}
        tabs={[
          { key: 'local', label: 'Live Deals' },
          { key: 'merchants', label: 'Stores' },
          { key: 'brands', label: 'Brand Perks' },
        ]}
        activeKey={tabMode}
        onChange={setTabMode}
      />

      {tabMode === 'local' ? (
        <>
          {/* Search Bar */}
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: t.surface,
                borderColor: searchFocused ? t.gold : t.border,
              },
            ]}>
            <LocaljiIcon name="search" size={18} />
            <TextInput
              ref={searchInputRef}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => {
                setDebouncedQuery(query);
                runSearch(true, query);
              }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search deals or stores..."
              placeholderTextColor={t.textMuted}
              style={[styles.searchInput, { color: t.textWhite }]}
              returnKeyType="search"
              autoCorrect={false}
            />
            {search_loading && (search_results?.length || 0) > 0 ? (
              <ActivityIndicator size="small" color={t.gold} />
            ) : null}
            {query ? (
              <TouchableOpacity
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  triggerSelectionHaptic();
                  setQuery('');
                  setDebouncedQuery('');
                }}>
                <Ionicons name="close-circle" size={18} color={t.textMuted} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[
                styles.barActionBtn,
                { backgroundColor: t.surfaceLight, borderColor: t.border },
                (selectedCategory || minDiscount) && { backgroundColor: t.goldFaint, borderColor: t.gold },
              ]}
              onPress={() => {
                triggerSelectionHaptic();
                setSheetMode('filter');
              }}>
              <LocaljiIcon
                name="filter"
                size={16}
                active={Boolean(selectedCategory || minDiscount)}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.barActionBtn,
                { backgroundColor: t.surfaceLight, borderColor: t.border },
                sortBy !== 'recent' && { backgroundColor: t.goldFaint, borderColor: t.gold },
              ]}
              onPress={() => setSheetMode('sort')}>
              <LocaljiIcon
                name="sort"
                size={16}
                active={sortBy !== 'recent'}
              />
            </TouchableOpacity>
          </View>

          {/* Horizontal Category Pills */}
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catScroll}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.catPill,
                  { backgroundColor: t.surface, borderColor: t.border },
                  !selectedCategory && { backgroundColor: t.gold, borderColor: t.gold },
                ]}
                onPress={() => setSelectedCategory(null)}>
                <Text
                  style={[
                    styles.catPillText,
                    { color: t.textSecondary },
                    !selectedCategory && styles.catPillTextActive,
                  ]}>
                  All
                </Text>
              </TouchableOpacity>
              {(categories_array || []).map(cat => {
                const active = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    activeOpacity={0.85}
                    style={[
                      styles.catPill,
                      { backgroundColor: t.surface, borderColor: t.border },
                      active && { backgroundColor: t.gold, borderColor: t.gold },
                    ]}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setSelectedCategory(active ? null : cat.id);
                    }}>
                    <LocaljiIcon
                      name={getCategorySvgIconName(cat.name)}
                      size={14}
                      inkColor={active ? '#FFFFFF' : undefined}
                      accentColor={active ? '#FFFFFF' : undefined}
                    />
                    <Text
                      style={[
                        styles.catPillText,
                        { color: t.textSecondary },
                        active && styles.catPillTextActive,
                      ]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {(!search_loaded || search_loading) && !refreshing && (!search_results || search_results.length === 0) ? (
            <ListSkeleton variant="grid" />
          ) : (
            <FlatList
              keyboardShouldPersistTaps="handled"
              removeClippedSubviews
              initialNumToRender={8}
              maxToRenderPerBatch={8}
              windowSize={5}
              scrollEventThrottle={16}
          onScroll={e => onScrollOffset(e.nativeEvent.contentOffset.y)}
          onScrollEndDrag={onScrollEnd}
          onMomentumScrollEnd={onScrollEnd}
              data={gridOffers}
              numColumns={2}
              key="offers-grid-2col"
              keyExtractor={item => String(item.id)}
              columnWrapperStyle={styles.gridRow}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              bounces
              overScrollMode="always"
              decelerationRate="normal"
              contentContainerStyle={[styles.listContent, { paddingBottom: 110 + insets.bottom }]}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#FF6200']}
                  tintColor="#FF6200"
                />
              }
              ListHeaderComponent={
                spotlightOffer ? (
                  <ScalePressable
                    style={styles.spotlightWrap}
                    onPress={() =>
                      props.navigation.navigate('OfferDetailsScreen', {
                        offerId: spotlightOffer.id,
                        offer: spotlightOffer,
                      })
                    }>
                    <GlassCard peach style={styles.spotlightCard}>
                      <View style={styles.spotlightRow}>
                        <Image
                          source={{ uri: getOfferImageUri(spotlightOffer) }}
                          style={styles.spotlightThumb}
                          resizeMode="cover"
                        />
                        <View style={styles.spotlightInfo}>
                          <View style={styles.spotlightBadge}>
                            <Text style={styles.spotlightBadgeText}>FEATURED</Text>
                          </View>
                          <Text style={[styles.spotlightTitle, { color: t.textWhite }]} numberOfLines={2}>
                            {spotlightOffer.title}
                          </Text>
                          <Text style={[styles.spotlightSub, { color: t.textMuted }]} numberOfLines={1}>
                            {spotlightOffer.business_name}
                          </Text>
                        </View>
                        <View style={styles.spotlightCta}>
                          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                        </View>
                      </View>
                    </GlassCard>
                  </ScalePressable>
                ) : null
              }
              ListEmptyComponent={
                !spotlightOffer ? (
                  <EmptyState
                    icon="search-outline"
                    title="No Matching Deals"
                    subtitle="Try adjusting your search or filter options."
                  />
                ) : null
              }
              renderItem={({ item }) => (
                <OfferGridCard
                  item={item}
                  t={t}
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
          <View
            style={[
              styles.searchBox,
              { backgroundColor: t.surface, borderColor: searchFocused ? t.gold : t.border },
            ]}>
            <LocaljiIcon name="search" size={18} />
            <TextInput
              value={merchantQuery}
              onChangeText={setMerchantQuery}
              onSubmitEditing={() => {
                setDebouncedMerchantQuery(merchantQuery);
                runMerchantSearch(true, merchantQuery);
              }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search stores, areas..."
              placeholderTextColor={t.textMuted}
              style={[styles.searchInput, { color: t.textWhite }]}
              returnKeyType="search"
              autoCorrect={false}
            />
            {merchants_list_loading && (merchants_list_array?.length || 0) > 0 ? (
              <ActivityIndicator size="small" color={t.gold} />
            ) : null}
            {merchantQuery ? (
              <TouchableOpacity
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  setMerchantQuery('');
                  setDebouncedMerchantQuery('');
                }}>
                <Ionicons name="close-circle" size={18} color={t.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
          {(!merchants_loaded || merchants_list_loading) && !refreshing && (!merchants_list_array || merchants_list_array.length === 0) ? (
            <ListSkeleton variant="grid" />
          ) : (
            <FlatList
              keyboardShouldPersistTaps="handled"
              removeClippedSubviews
              initialNumToRender={8}
              maxToRenderPerBatch={8}
              windowSize={5}
              scrollEventThrottle={16}
          onScroll={e => onScrollOffset(e.nativeEvent.contentOffset.y)}
          onScrollEndDrag={onScrollEnd}
          onMomentumScrollEnd={onScrollEnd}
              data={merchants_list_array}
              numColumns={2}
              key="merchants-grid-2col"
              keyExtractor={item => `m-${item.id}`}
              columnWrapperStyle={styles.gridRow}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              bounces
              overScrollMode="always"
              decelerationRate="normal"
              contentContainerStyle={[styles.listContent, { paddingBottom: 110 + insets.bottom }]}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#FF6200']}
                  tintColor="#FF6200"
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
                <MerchantGridCard
                  item={item}
                  t={t}
                  onPress={m =>
                    props.navigation.navigate('MerchantProfileScreen', { merchantId: m.id })
                  }
                />
              )}
            />
          )}
        </>
      ) : (!brand_offers_loaded || brand_offers_loading) && !refreshing && (!brand_offers_array || brand_offers_array.length === 0) ? (
        <ListSkeleton variant="list" />
      ) : (
        <FlatList
          scrollEventThrottle={16}
          onScroll={e => onScrollOffset(e.nativeEvent.contentOffset.y)}
          onScrollEndDrag={onScrollEnd}
          onMomentumScrollEnd={onScrollEnd}
          data={brand_offers_array}
          keyExtractor={item => String(item.id)}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          bounces
          overScrollMode="always"
          decelerationRate="normal"
          contentContainerStyle={[styles.brandListContent, { paddingBottom: 110 + insets.bottom }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#FF6200']}
              tintColor="#FF6200"
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="globe-outline"
              title="No Brand Offers"
              subtitle="Official national brand deals will appear here."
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
            style={[
              styles.sheetCard,
              {
                backgroundColor: t.surface,
                borderColor: t.border,
                paddingBottom: 24 + insets.bottom,
              },
            ]}>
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
                      { backgroundColor: t.surfaceLight, borderColor: t.border },
                      !selectedCategory && { backgroundColor: t.gold, borderColor: t.gold },
                    ]}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setSelectedCategory(null);
                      setSheetMode(null);
                    }}>
                    <Text
                      style={[
                        styles.filterText,
                        { color: t.textSecondary },
                        !selectedCategory && styles.filterTextActive,
                      ]}>
                      All Categories
                    </Text>
                  </TouchableOpacity>
                  {(categories_array || []).map(cat => {
                    const active = selectedCategory === cat.id;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[
                          styles.filterPill,
                          { backgroundColor: t.surfaceLight, borderColor: t.border },
                          active && { backgroundColor: t.gold, borderColor: t.gold },
                        ]}
                        onPress={() => {
                          triggerSelectionHaptic();
                          setSelectedCategory(active ? null : cat.id);
                          setSheetMode(null);
                        }}>
                        <Text
                          style={[
                            styles.filterText,
                            { color: t.textSecondary },
                            active && styles.filterTextActive,
                          ]}>
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.sheetLabel, { color: t.gold, marginTop: 16 }]}>
                  MINIMUM DISCOUNT
                </Text>
                <View style={styles.sheetChips}>
                  <TouchableOpacity
                    style={[
                      styles.filterPill,
                      { backgroundColor: t.surfaceLight, borderColor: t.border },
                      minDiscount === 20 && { backgroundColor: t.gold, borderColor: t.gold },
                    ]}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setMinDiscount(minDiscount === 20 ? null : 20);
                      setSheetMode(null);
                    }}>
                    <Text
                      style={[
                        styles.filterText,
                        { color: t.textSecondary },
                        minDiscount === 20 && styles.filterTextActive,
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
                ].map(s => {
                  const active = sortBy === s.key;
                  return (
                    <TouchableOpacity
                      key={s.key}
                      style={[
                        styles.filterPill,
                        { backgroundColor: t.surfaceLight, borderColor: t.border },
                        active && { backgroundColor: t.gold, borderColor: t.gold },
                      ]}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSortBy(s.key);
                        setSheetMode(null);
                      }}>
                      <Text
                        style={[
                          styles.filterText,
                          { color: t.textSecondary },
                          active && styles.filterTextActive,
                        ]}>
                        {s.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default ExploreScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: '#EBECEF',
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: '#FF6200',
  },
  tabText: {
    fontWeight: '700',
    fontSize: 13,
    color: '#6E6259',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  topTabs: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 0,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 2,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EBECEF',
  },
  searchBoxFocused: {
    borderColor: '#FF6200',
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A1512',
  },
  barActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.2)',
    backgroundColor: '#FFF8F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  barActionActive: {
    borderColor: '#FF6200',
    backgroundColor: '#FFF1E6',
  },
  catScroll: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
  },
  catPillActive: {
    backgroundColor: '#FF6200',
    borderColor: '#FF6200',
  },
  catPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1512',
  },
  catPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  spotlightWrap: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  spotlightCard: {
    borderRadius: 16,
    padding: 12,
    overflow: 'hidden',
  },
  spotlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  spotlightThumb: {
    width: 66,
    height: 66,
    borderRadius: 12,
    backgroundColor: '#FFE7D4',
  },
  spotlightInfo: {
    flex: 1,
    flexShrink: 1,
  },
  spotlightBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FF6200',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 4,
  },
  spotlightBadgeText: {
    fontFamily: fonts.heading,
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  spotlightTitle: {
    fontFamily: fonts.display,
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1512',
    lineHeight: 20,
  },
  spotlightSub: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: '#6E6259',
    marginTop: 2,
  },
  spotlightCta: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FF6200',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridRow: {
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 12,
  },
  gridCol: {
    width: GRID_CARD_WIDTH,
  },
  gridCard: {
    borderRadius: 16,
    padding: 10,
  },
  thumbWrap: {
    height: 110,
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FF6200',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  distanceBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(26, 21, 18, 0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  distanceBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  dealsBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(26, 21, 18, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dealsBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  cardBody: {
    paddingTop: 10,
    paddingHorizontal: 2,
    gap: 3,
  },
  cardTitle: {
    flexShrink: 1,
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: '800',
    color: '#1A1512',
    lineHeight: 19,
    minHeight: 38,
  },
  cardSub: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: '#6E6259',
    fontWeight: '600',
  },
  cardLeft: {
    fontFamily: fonts.heading,
    fontSize: 11,
    color: '#16A34A',
    fontWeight: '700',
    marginTop: 2,
  },
  cardDist: {
    fontFamily: fonts.heading,
    fontSize: 11,
    color: '#FF6200',
    fontWeight: '700',
    marginTop: 2,
  },
  listContent: {
    paddingTop: 6,
    paddingBottom: 120,
    flexGrow: 1,
  },
  brandListContent: {
    paddingTop: 12,
    paddingBottom: 120,
    flexGrow: 1,
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#1A1512' },
  sheetLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: '#FF6200',
    marginBottom: 8,
  },
  sheetChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#FFF8F2',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
  },
  filterActive: {
    backgroundColor: '#FF6200',
    borderColor: '#FF6200',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A1512',
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
