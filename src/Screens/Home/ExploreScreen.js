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
  Modal,
  RefreshControl,
  Dimensions,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import CustomHeader from '../../Component/CustomHeader';
import GlassCard from '../../Component/GlassCard';
import BrandOfferCard from '../../Component/BrandOfferCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';
import { getOfferImageUri, getMerchantImageUri } from '../../Utils/media';
import { formatCurrency } from '../../Utils/validation';

const { width: SCREEN_W } = Dimensions.get('window');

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

const OfferGridCard = ({ item, onPress }) => {
  const discountLabel =
    item?.discount_type === 'percentage'
      ? `${item.discount_value}% OFF`
      : item?.discount_value
      ? `${formatCurrency(item.discount_value)} OFF`
      : 'DEAL';

  return (
    <ScalePressable style={styles.gridCol} onPress={() => onPress(item)}>
      <GlassCard style={styles.gridCard}>
        <View style={styles.thumbWrap}>
          <Image
            source={{ uri: getOfferImageUri(item) }}
            style={styles.thumbImg}
            resizeMode="cover"
          />
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>{discountLabel}</Text>
          </View>
          {item?.distance_km !== null && item?.distance_km !== undefined ? (
            <View style={styles.distanceBadge}>
              <Ionicons name="location" size={10} color="#FFFFFF" />
              <Text style={styles.distanceBadgeText}>{item.distance_km} km</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item?.title || 'Local Offer'}
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {item?.business_name || 'Local Store'}
          </Text>
          {item?.remaining_coupons !== undefined ? (
            <Text style={styles.cardLeft} numberOfLines={1}>
              {item.remaining_coupons} left
            </Text>
          ) : null}
        </View>
      </GlassCard>
    </ScalePressable>
  );
};

const MerchantGridCard = ({ item, onPress }) => (
  <ScalePressable style={styles.gridCol} onPress={() => onPress(item)}>
    <GlassCard style={styles.gridCard}>
      <View style={styles.thumbWrap}>
        <Image
          source={{ uri: getMerchantImageUri(item) }}
          style={styles.thumbImg}
          resizeMode="cover"
        />
        <View style={styles.dealsBadge}>
          <Text style={styles.dealsBadgeText}>
            {item?.active_campaigns_count || 0} deals
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item?.business_name}
        </Text>
        <Text style={styles.cardSub} numberOfLines={1}>
          {item?.category_name || 'Local Store'} • {item?.city}
        </Text>
        {item?.distance_km !== null && item?.distance_km !== undefined ? (
          <Text style={styles.cardDist} numberOfLines={1}>
            {item.distance_km} km away
          </Text>
        ) : null}
      </View>
    </GlassCard>
  </ScalePressable>
);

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
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSort);
  const [minDiscount, setMinDiscount] = useState(null);
  const [tabMode, setTabMode] = useState('local'); // 'local' | 'merchants' | 'brands'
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

  const runSearch = useCallback(
    async (force = false) => {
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
        force,
      );
    },
    [query, selectedCategory, activeCity, sortBy, minDiscount, selected_location],
  );

  const runMerchantSearch = useCallback(
    async (force = false) => {
      await FetchMerchantsList(
        {
          q: merchantQuery.trim(),
          city: activeCity,
          lat: selected_location?.latitude,
          lng: selected_location?.longitude,
        },
        force,
      );
    },
    [merchantQuery, activeCity, selected_location],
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
    <LinearGradient
      colors={['#FFFFFF', '#FFFBF6', '#FFF5EB']}
      style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* Subtle Ambient Radial Glow Behind Search Header */}
      <View pointerEvents="none" style={styles.glowWrap}>
        <Svg width={SCREEN_W} height={240}>
          <Defs>
            <RadialGradient id="exploreGlow" cx="50%" cy="40%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#FF6B00" stopOpacity="0.14" />
              <Stop offset="60%" stopColor="#FF9E44" stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#FFF5EB" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse
            cx={SCREEN_W / 2}
            cy={105}
            rx={SCREEN_W * 0.48}
            ry={100}
            fill="url(#exploreGlow)"
          />
        </Svg>
      </View>

      <CustomHeader title="Explore Deals" subtitle="DISCOVER & FILTER" />

      {/* Offers vs Merchants vs Brands Switch */}
      <View style={styles.tabRow}>
        {[
          { key: 'local', label: 'Offers' },
          { key: 'merchants', label: 'Merchants' },
          { key: 'brands', label: 'Brands' },
        ].map(tab => {
          const active = tabMode === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.85}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => setTabMode(tab.key)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {tabMode === 'local' ? (
        <>
          {/* Floating Glass Search Bar */}
          <View
            style={[
              styles.searchBox,
              searchFocused && styles.searchBoxFocused,
            ]}>
            <Ionicons name="search" size={18} color="#FF6200" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={runSearch}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search deals, stores..."
              placeholderTextColor="#8C7F75"
              style={styles.searchInput}
              returnKeyType="search"
            />
            {query ? (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color="#8C7F75" />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={[
                styles.barActionBtn,
                (selectedCategory || minDiscount) && styles.barActionActive,
              ]}
              onPress={() => setSheetMode('filter')}>
              <Ionicons
                name="options-outline"
                size={16}
                color={selectedCategory || minDiscount ? '#FF6200' : '#6E6259'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.barActionBtn,
                sortBy !== 'recent' && styles.barActionActive,
              ]}
              onPress={() => setSheetMode('sort')}>
              <Ionicons
                name="swap-vertical-outline"
                size={16}
                color={sortBy !== 'recent' ? '#FF6200' : '#6E6259'}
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
                style={[styles.catPill, !selectedCategory && styles.catPillActive]}
                onPress={() => setSelectedCategory(null)}>
                <Text style={[styles.catPillText, !selectedCategory && styles.catPillTextActive]}>
                  All
                </Text>
              </TouchableOpacity>
              {(categories_array || []).map(cat => {
                const active = selectedCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    activeOpacity={0.85}
                    style={[styles.catPill, active && styles.catPillActive]}
                    onPress={() => setSelectedCategory(active ? null : cat.id)}>
                    <Ionicons
                      name={cat.icon || 'pricetag-outline'}
                      size={13}
                      color={active ? '#FFFFFF' : '#FF6200'}
                    />
                    <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {search_loading && !refreshing ? (
            <Loader />
          ) : (
            <FlatList
              data={gridOffers}
              numColumns={2}
              key="offers-grid-2col"
              keyExtractor={item => String(item.id)}
              columnWrapperStyle={styles.gridRow}
              keyboardDismissMode="on-drag"
              bounces
              overScrollMode="always"
              decelerationRate="normal"
              contentContainerStyle={styles.listContent}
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
                      <View style={styles.spotlightTopHighlight} />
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
                          <Text style={styles.spotlightTitle} numberOfLines={2}>
                            {spotlightOffer.title}
                          </Text>
                          <Text style={styles.spotlightSub} numberOfLines={1}>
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
              searchFocused && styles.searchBoxFocused,
            ]}>
            <Ionicons name="search" size={18} color="#FF6200" />
            <TextInput
              value={merchantQuery}
              onChangeText={setMerchantQuery}
              onSubmitEditing={runMerchantSearch}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search merchants, areas..."
              placeholderTextColor="#8C7F75"
              style={styles.searchInput}
              returnKeyType="search"
            />
            {merchantQuery ? (
              <TouchableOpacity onPress={() => setMerchantQuery('')}>
                <Ionicons name="close-circle" size={18} color="#8C7F75" />
              </TouchableOpacity>
            ) : null}
          </View>
          {merchants_list_loading && !refreshing ? (
            <Loader />
          ) : (
            <FlatList
              data={merchants_list_array}
              numColumns={2}
              key="merchants-grid-2col"
              keyExtractor={item => `m-${item.id}`}
              columnWrapperStyle={styles.gridRow}
              keyboardDismissMode="on-drag"
              bounces
              overScrollMode="always"
              decelerationRate="normal"
              contentContainerStyle={styles.listContent}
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
          keyboardDismissMode="on-drag"
          bounces
          overScrollMode="always"
          decelerationRate="normal"
          contentContainerStyle={styles.listContent}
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
          <TouchableOpacity activeOpacity={1} style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {sheetMode === 'filter' ? 'Filter Deals' : 'Sort Deals By'}
              </Text>
              <TouchableOpacity onPress={() => setSheetMode(null)}>
                <Ionicons name="close" size={22} color="#6E6259" />
              </TouchableOpacity>
            </View>

            {sheetMode === 'filter' ? (
              <>
                <Text style={styles.sheetLabel}>CATEGORY</Text>
                <View style={styles.sheetChips}>
                  <TouchableOpacity
                    style={[styles.filterPill, !selectedCategory && styles.filterActive]}
                    onPress={() => {
                      setSelectedCategory(null);
                      setSheetMode(null);
                    }}>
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
                      onPress={() => {
                        setSelectedCategory(selectedCategory === cat.id ? null : cat.id);
                        setSheetMode(null);
                      }}>
                      <Text
                        style={[
                          styles.filterText,
                          selectedCategory === cat.id && styles.filterTextActive,
                        ]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.sheetLabel, { marginTop: 14 }]}>MINIMUM DISCOUNT</Text>
                <View style={styles.sheetChips}>
                  <TouchableOpacity
                    style={[styles.filterPill, minDiscount === 20 && styles.filterActive]}
                    onPress={() => {
                      setMinDiscount(minDiscount === 20 ? null : 20);
                      setSheetMode(null);
                    }}>
                    <Text
                      style={[
                        styles.filterText,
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
                ].map(s => (
                  <TouchableOpacity
                    key={s.key}
                    style={[styles.filterPill, sortBy === s.key && styles.filterActive]}
                    onPress={() => {
                      setSortBy(s.key);
                      setSheetMode(null);
                    }}>
                    <Text
                      style={[
                        styles.filterText,
                        sortBy === s.key && styles.filterTextActive,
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
  glowWrap: {
    position: 'absolute',
    top: 30,
    left: 0,
    right: 0,
  },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.25)',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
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
    marginBottom: 14,
  },
  spotlightCard: {
    borderRadius: 24,
    padding: 14,
    overflow: 'hidden',
  },
  spotlightTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  spotlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  spotlightThumb: {
    width: 66,
    height: 66,
    borderRadius: 16,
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
    borderRadius: 8,
    marginBottom: 4,
  },
  spotlightBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  spotlightTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1512',
    lineHeight: 20,
  },
  spotlightSub: {
    fontSize: 12,
    color: '#6E6259',
    marginTop: 2,
  },
  spotlightCta: {
    width: 34,
    height: 34,
    borderRadius: 12,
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
    flex: 1,
  },
  gridCard: {
    borderRadius: 22,
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
  },
  thumbWrap: {
    height: 108,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#FFF1E6',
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
    fontSize: 14,
    fontWeight: '800',
    color: '#1A1512',
    lineHeight: 19,
    minHeight: 38,
  },
  cardSub: {
    flexShrink: 1,
    fontSize: 12,
    color: '#6E6259',
    fontWeight: '600',
  },
  cardLeft: {
    fontSize: 11,
    color: '#16A34A',
    fontWeight: '700',
    marginTop: 2,
  },
  cardDist: {
    fontSize: 11,
    color: '#FF6200',
    fontWeight: '700',
    marginTop: 2,
  },
  listContent: {
    paddingTop: 4,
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
