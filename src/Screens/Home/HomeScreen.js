import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Animated,
  RefreshControl,
  Dimensions,
  StatusBar,
  StyleSheet,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import { useTabBarVisibility } from '../../context/tab_bar_context';
import OfferCard from '../../Component/OfferCard';
import MerchantCard from '../../Component/MerchantCard';
import Loader from '../../Component/Loader';
import HomeSkeleton from '../../Component/HomeSkeleton';
import EmptyState from '../../Component/EmptyState';
import ScalePressable from '../../Component/ScalePressable';
import FadeImage from '../../Component/FadeImage';
import LocaljiIcon, { getCategorySvgIconName } from '../../Component/LocaljiIcon';
import { triggerLightImpact, triggerSelectionHaptic } from '../../Utils/haptics';
import axios from 'axios';
import { ACCEPT_HEADER, search_offers_url } from '../../Utils/baseUrl';
import colors from '../../Utils/colors';
import { getOfferImageUri } from '../../Utils/media';
import { formatCurrency } from '../../Utils/validation';
import { fonts } from '../../Utils/typography';

const HomeScreen = props => {
  const { user_info } = useLoginContext();
  const insets = useSafeAreaInsets();
  const {
    categories_array,
    selected_location,
    location_status,
    gps_loading,
    theme,
    FetchCategories,
    DetectAndPinpointCity,
  } = useBasicContext();
  const hasDetectedLocation =
    location_status === 'granted' &&
    selected_location?.latitude !== null &&
    selected_location?.latitude !== undefined &&
    selected_location?.longitude !== null &&
    selected_location?.longitude !== undefined;
  const t = theme || colors;
  const { FetchHomeFeed, home_feed, home_loading, home_loaded } = useOfferContext();
  const { onScrollOffset, onScrollEnd } = useTabBarVisibility();

  const [refreshing, setRefreshing] = useState(false);
  const [compactVisible, setCompactVisible] = useState(false);
  const [categoryBottomY, setCategoryBottomY] = useState(190);
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [homeSearchFocused, setHomeSearchFocused] = useState(false);
  const [compactSearchFocused, setCompactSearchFocused] = useState(false);
  const [remoteSearchOffers, setRemoteSearchOffers] = useState([]);
  const [remoteSearching, setRemoteSearching] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;
  const spotlightScrollX = useRef(new Animated.Value(0)).current;
  const compactVisibleRef = useRef(false);
  const compactThreshold = Math.max(140, categoryBottomY - 24);
  const spotlightListRef = useRef(null);
  const spotlightPausedRef = useRef(false);
  const loopIdxRef = useRef(1);
  const wrapTimerRef = useRef(null);

  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      onScrollOffset(value);
      if (value >= compactThreshold && !compactVisibleRef.current) {
        compactVisibleRef.current = true;
        setCompactVisible(true);
      } else if (value < compactThreshold && compactVisibleRef.current) {
        compactVisibleRef.current = false;
        setCompactVisible(false);
      }
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, compactThreshold, onScrollOffset]);

  const loadData = useCallback(
    async (force = false) => {
      if (!hasDetectedLocation) {
        return;
      }
      await Promise.all([
        FetchCategories(force),
        FetchHomeFeed(
          {
            lat: selected_location.latitude,
            lng: selected_location.longitude,
            city: selected_location.city,
          },
          props,
          force,
        ),
      ]);
    },
    [hasDetectedLocation, selected_location],
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData(true);
    setRefreshing(false);
  };

  const openOffer = item => {
    props.navigation.navigate('OfferDetailsScreen', { offerId: item.id, offer: item });
  };

  const openMerchant = item => {
    props.navigation.navigate('MerchantProfileScreen', { merchantId: item.id });
  };

  const submitHomeSearch = (overrideText = null, autoFocus = false) => {
    const q = String(overrideText !== null ? overrideText : homeSearchQuery).trim();
    triggerSelectionHaptic();
    props.navigation.navigate('ExploreTab', {
      initialQuery: q,
      autoFocusSearch: autoFocus,
      focusSearchTs: Date.now(),
    });
  };

  useEffect(() => {
    const q = homeSearchQuery.trim();
    if (!q) {
      setRemoteSearchOffers([]);
      setRemoteSearching(false);
      return;
    }
    let cancelled = false;
    setRemoteSearching(true);
    const timer = setTimeout(async () => {
      try {
        const cityParam =
          selected_location?.city && selected_location.city !== 'Nearby (GPS)'
            ? selected_location.city
            : undefined;
        const res = await axios.get(search_offers_url, {
          params: {
            q,
            city: cityParam,
            lat: selected_location?.latitude,
            lng: selected_location?.longitude,
          },
          headers: { Accept: ACCEPT_HEADER },
        });
        if (!cancelled && res.data?.success === 1) {
          setRemoteSearchOffers(res.data.data || []);
        }
      } catch (_err) {
        // Keep local matches if offline
      } finally {
        if (!cancelled) setRemoteSearching(false);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [homeSearchQuery, selected_location?.city, selected_location?.latitude, selected_location?.longitude]);

  const quickSearchResults = useMemo(() => {
    const q = homeSearchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    const seenOfferIds = new Set();
    const offerPools = [
      ...remoteSearchOffers,
      ...(home_feed?.featured || []),
      ...(home_feed?.nearby || []),
      ...(home_feed?.trending || []),
      ...(home_feed?.recommended || []),
      ...(home_feed?.recent || []),
    ];
    for (const o of offerPools) {
      if (!o?.id || seenOfferIds.has(o.id)) continue;
      seenOfferIds.add(o.id);
      const hay = `${o.title || ''} ${o.business_name || ''} ${o.category_name || ''} ${o.description || ''}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({ kind: 'offer', key: `o-${o.id}`, item: o });
      }
      if (results.length >= 4) break;
    }
    for (const m of home_feed?.popular_merchants || []) {
      const hay = `${m.business_name || ''} ${m.category_name || ''} ${m.city || ''}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({ kind: 'merchant', key: `m-${m.id}`, item: m });
      }
      if (results.length >= 6) break;
    }
    for (const b of home_feed?.brand_offers || []) {
      const hay = `${b.brand_name || ''} ${b.title || ''} ${b.coupon_code || ''}`.toLowerCase();
      if (hay.includes(q)) {
        results.push({ kind: 'brand', key: `b-${b.id}`, item: b });
      }
      if (results.length >= 7) break;
    }
    return results.slice(0, 6);
  }, [homeSearchQuery, remoteSearchOffers, home_feed]);

  const renderQuickResults = (isSticky = false) => {
    const q = homeSearchQuery.trim();
    if (!q) return null;
    return (
      <View
        style={[
          styles.quickResultsCard,
          isSticky && styles.quickResultsCardSticky,
          { backgroundColor: t.surface, borderColor: t.border },
        ]}>
        {quickSearchResults.length > 0 ? (
          quickSearchResults.map(res => {
            const title =
              res.kind === 'merchant' ? res.item.business_name : res.item.title;
            const sub =
              res.kind === 'merchant'
                ? `${res.item.category_name || 'Store'} • ${res.item.city || 'Nearby'}`
                : res.kind === 'brand'
                ? `${res.item.brand_name} • Brand Perk`
                : `${res.item.business_name}${res.item.discount_value ? ` • ${res.item.discount_type === 'percentage' ? `${res.item.discount_value}% OFF` : `${formatCurrency(res.item.discount_value)} OFF`}` : ''}`;
            const badge =
              res.kind === 'merchant'
                ? 'STORE'
                : res.kind === 'brand'
                ? 'BRAND'
                : 'DEAL';
            return (
              <TouchableOpacity
                key={res.key}
                activeOpacity={0.75}
                style={[styles.quickResultRow, { borderBottomColor: t.border }]}
                onPress={() => {
                  triggerSelectionHaptic();
                  if (res.kind === 'merchant') openMerchant(res.item);
                  else if (res.kind === 'brand') {
                    props.navigation.navigate('BrandOfferDetailsScreen', { brandOffer: res.item });
                  } else openOffer(res.item);
                }}>
                <View style={styles.quickResultTextWrap}>
                  <Text style={[styles.quickResultTitle, { color: t.textWhite }]} numberOfLines={1}>
                    {title}
                  </Text>
                  <Text style={[styles.quickResultSub, { color: t.textMuted }]} numberOfLines={1}>
                    {sub}
                  </Text>
                </View>
                <View style={[styles.quickResultBadge, { backgroundColor: t.goldFaint }]}>
                  <Text style={[styles.quickResultBadgeText, { color: t.gold }]}>{badge}</Text>
                </View>
              </TouchableOpacity>
            );
          })
        ) : (
          <Text style={[styles.quickResultEmpty, { color: t.textMuted }]}>
            {remoteSearching
              ? `Searching "${q}"...`
              : `No quick matches for "${q}". Search the full catalog in Explore.`}
          </Text>
        )}
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.quickResultsFooter}
          onPress={() => submitHomeSearch()}>
          <Text style={[styles.quickResultsFooterText, { color: t.gold }]} numberOfLines={1}>
            See all results for "{q}" in Explore
          </Text>
          <Ionicons name="arrow-forward" size={16} color={t.gold} />
        </TouchableOpacity>
      </View>
    );
  };

  const spotlightItems = useMemo(() => {
    const picked = [];
    const seen = new Set();
    for (const o of [...(home_feed?.featured || []), ...(home_feed?.nearby || [])]) {
      if (!o?.id || seen.has(o.id)) continue;
      seen.add(o.id);
      picked.push(o);
      if (picked.length >= 5) break;
    }
    return picked;
  }, [home_feed]);
  const isLooping = spotlightItems.length > 1;
  const loopedSpotlights = isLooping
    ? [
        { ...spotlightItems[spotlightItems.length - 1], _loopKey: 'clone-last' },
        ...spotlightItems.map((it, i) => ({ ...it, _loopKey: `real-${it.id}-${i}` })),
        { ...spotlightItems[0], _loopKey: 'clone-first' },
      ]
    : spotlightItems.map((it, i) => ({ ...it, _loopKey: `single-${it.id}-${i}` }));
  const screenWidth = Dimensions.get('window').width;
  const spotlightGap = 10;
  const spotlightSideInset = isLooping ? 26 : 16;
  const spotlightCardWidth = screenWidth - spotlightSideInset * 2;
  const spotlightSnapInterval = spotlightCardWidth + spotlightGap;

  useEffect(() => {
    if (!isLooping) {
      loopIdxRef.current = 0;
      spotlightScrollX.setValue(0);
      return;
    }
    loopIdxRef.current = 1;
    spotlightScrollX.setValue(spotlightSnapInterval);
    const initTimer = setTimeout(() => {
      spotlightListRef.current?.scrollToOffset({
        offset: spotlightSnapInterval,
        animated: false,
      });
    }, 30);

    const timer = setInterval(() => {
      if (spotlightPausedRef.current) return;
      const nextLoopIdx = loopIdxRef.current + 1;
      loopIdxRef.current = nextLoopIdx;
      spotlightListRef.current?.scrollToOffset({
        offset: nextLoopIdx * spotlightSnapInterval,
        animated: true,
      });
      if (wrapTimerRef.current) clearTimeout(wrapTimerRef.current);
      if (nextLoopIdx >= spotlightItems.length + 1) {
        wrapTimerRef.current = setTimeout(() => {
          if (spotlightPausedRef.current) return;
          loopIdxRef.current = 1;
          spotlightListRef.current?.scrollToOffset({
            offset: spotlightSnapInterval,
            animated: false,
          });
          spotlightScrollX.setValue(spotlightSnapInterval);
        }, 460);
      }
    }, 4000);
    return () => {
      clearTimeout(initTimer);
      if (wrapTimerRef.current) clearTimeout(wrapTimerRef.current);
      clearInterval(timer);
    };
  }, [isLooping, spotlightItems.length, spotlightSnapInterval, spotlightScrollX]);

  const { hotDeals, trendingDeals, recommendedDeals, recentDeals } = useMemo(() => {
    const spotlightIdSet = new Set(spotlightItems.map(o => o.id));
    const nearbyPool = home_feed?.nearby || home_feed?.featured || [];
    const nonSpotlightNearby = nearbyPool.filter(d => !spotlightIdSet.has(d.id));
    const hot = (
      nonSpotlightNearby.length > 0
        ? nonSpotlightNearby
        : nearbyPool.filter(d => !spotlightItems[0] || d.id !== spotlightItems[0].id)
    ).slice(0, 6);

    const usedIds = new Set([...spotlightIdSet, ...hot.map(d => d.id)]);
    const trending = (home_feed?.trending || [])
      .filter(d => d?.id && !usedIds.has(d.id))
      .slice(0, 5);
    trending.forEach(d => usedIds.add(d.id));

    const recommended = (home_feed?.recommended || [])
      .filter(d => d?.id && !usedIds.has(d.id))
      .slice(0, 4);
    recommended.forEach(d => usedIds.add(d.id));

    const recent = (home_feed?.recent || [])
      .filter(d => d?.id && !usedIds.has(d.id))
      .slice(0, 4);

    return {
      hotDeals: hot,
      trendingDeals: trending,
      recommendedDeals: recommended,
      recentDeals: recent,
    };
  }, [home_feed, spotlightItems]);
  const topMerchants = home_feed?.popular_merchants || [];
  const brandDeals = (home_feed?.brand_offers || []).slice(0, 4);
  const topCategories = (categories_array || []).slice(0, 8);
  const totalSaved = Math.round(user_info?.stats?.total_saved || 0);
  const redeemedCount = user_info?.stats?.coupons_redeemed || 0;

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />

      {!hasDetectedLocation ? (
        <View style={styles.locationPlaceholder}>
          <EmptyState
            icon="location-outline"
            title="Detecting Your Location"
            subtitle="Waiting for GPS location before loading nearby deals and stores."
            actionLabel={gps_loading ? 'Detecting...' : 'Detect Location'}
            onAction={() => DetectAndPinpointCity(true)}
          />
        </View>
      ) : (!home_loaded || (home_loading && !refreshing)) && spotlightItems.length === 0 ? (
        <HomeSkeleton />
      ) : (
        <View style={styles.feedWrap}>
          {topCategories.length > 0 ? (
            <Animated.View
              pointerEvents={compactVisible ? 'auto' : 'none'}
              style={[
                styles.compactStickyBar,
                {
                  backgroundColor: t.surface,
                  borderBottomColor: t.border,
                  elevation: compactVisible ? 6 : 0,
                  opacity: scrollY.interpolate({
                    inputRange: [Math.max(0, compactThreshold - 56), compactThreshold],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      translateY: scrollY.interpolate({
                        inputRange: [Math.max(0, compactThreshold - 56), compactThreshold],
                        outputRange: [-18, 0],
                        extrapolate: 'clamp',
                      }),
                    },
                    {
                      scale: scrollY.interpolate({
                        inputRange: [Math.max(0, compactThreshold - 56), compactThreshold],
                        outputRange: [0.97, 1],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}>
              <View
                style={[
                  styles.compactSearchBar,
                  {
                    backgroundColor: t.surfaceLight,
                    borderColor: compactSearchFocused ? t.gold : t.border,
                  },
                ]}>
                <LocaljiIcon name="search" size={16} />
                <TextInput
                  value={homeSearchQuery}
                  onChangeText={setHomeSearchQuery}
                  onFocus={() => setCompactSearchFocused(true)}
                  onBlur={() => setCompactSearchFocused(false)}
                  onSubmitEditing={() => submitHomeSearch()}
                  placeholder="Search stores, restaurants, or deals"
                  placeholderTextColor={t.textMuted}
                  style={[styles.searchInput, { color: t.textWhite }]}
                  returnKeyType="search"
                  autoCorrect={false}
                />
                {homeSearchQuery ? (
                  <TouchableOpacity
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setHomeSearchQuery('');
                    }}>
                    <Ionicons name="close-circle" size={17} color={t.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.compactCatScroll}>
                {topCategories.map(cat => (
                  <TouchableOpacity
                    key={cat.id}
                    activeOpacity={0.85}
                    style={[
                      styles.compactCatPill,
                      { backgroundColor: t.surfaceLight, borderColor: t.border },
                    ]}
                    onPress={() => {
                      triggerSelectionHaptic();
                      props.navigation.navigate('ExploreTab', { categoryId: cat.id });
                    }}>
                    <LocaljiIcon name={getCategorySvgIconName(cat.name)} size={15} />
                    <Text style={[styles.compactCatText, { color: t.textSecondary }]} numberOfLines={1}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {compactVisible ? renderQuickResults(true) : null}
            </Animated.View>
          ) : null}

          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            overScrollMode="never"
            decelerationRate="normal"
            scrollEventThrottle={16}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true },
            )}
            onScrollEndDrag={onScrollEnd}
            onMomentumScrollEnd={onScrollEnd}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 + insets.bottom }]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#FF6200']}
                tintColor="#FF6200"
              />
            }>
          {/* 2x4 Category Grid */}
          {topCategories.length > 0 ? (
            <View
              style={[
                styles.categorySection,
                { backgroundColor: t.surface, borderColor: t.border },
              ]}
              onLayout={e => {
                const { y, height } = e.nativeEvent.layout;
                const bottom = Math.round(y + height);
                if (bottom > 100 && Math.abs(bottom - categoryBottomY) > 4) {
                  setCategoryBottomY(bottom);
                }
              }}>
              <View style={styles.categoryGrid}>
                {topCategories.map(cat => (
                  <View key={cat.id} style={styles.categoryCell}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={[
                        styles.categoryTile,
                        { backgroundColor: t.surfaceLight, borderColor: t.border },
                      ]}
                      onPress={() => {
                        triggerSelectionHaptic();
                        props.navigation.navigate('ExploreTab', { categoryId: cat.id });
                      }}>
                      <LocaljiIcon name={getCategorySvgIconName(cat.name)} size={28} />
                    </TouchableOpacity>
                    <Text style={[styles.categoryLabel, { color: t.textSecondary }]} numberOfLines={1} ellipsizeMode="tail">
                      {cat.name}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* Search Bar between Categories and Total Saved */}
          <Animated.View
            style={{
              opacity: scrollY.interpolate({
                inputRange: [Math.max(0, compactThreshold - 48), compactThreshold],
                outputRange: [1, 0.25],
                extrapolate: 'clamp',
              }),
              transform: [
                {
                  scale: scrollY.interpolate({
                    inputRange: [Math.max(0, compactThreshold - 48), compactThreshold],
                    outputRange: [1, 0.97],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}>
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: t.surface,
                  borderColor: homeSearchFocused ? t.gold : t.border,
                },
              ]}>
              <LocaljiIcon name="search" size={18} />
              <TextInput
                value={homeSearchQuery}
                onChangeText={setHomeSearchQuery}
                onFocus={() => setHomeSearchFocused(true)}
                onBlur={() => setHomeSearchFocused(false)}
                onSubmitEditing={() => submitHomeSearch()}
                placeholder="Search stores, restaurants, or deals"
                placeholderTextColor={t.textMuted}
                style={[styles.searchInput, { color: t.textWhite }]}
                returnKeyType="search"
                autoCorrect={false}
              />
              {homeSearchQuery ? (
                <TouchableOpacity
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setHomeSearchQuery('');
                  }}>
                  <Ionicons name="close-circle" size={18} color={t.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
          </Animated.View>

          {!compactVisible ? renderQuickResults(false) : null}

          {/* Savings Summary Card */}
          <ScalePressable
            scaleTo={0.97}
            style={[
              styles.savingsBanner,
              { backgroundColor: t.surface, borderColor: t.border },
            ]}
            onPress={() => props.navigation.navigate('SavingsScreen')}>
            <View style={[styles.savingsIconBox, { backgroundColor: t.surfaceMint }]}>
              <LocaljiIcon name="savings" size={20} accentColor={t.success} />
            </View>
            <View style={styles.savingsTextWrap}>
              <Text style={[styles.savingsTitle, { color: t.textWhite }]} numberOfLines={1} ellipsizeMode="tail">
                Total saved: {formatCurrency(totalSaved)}
              </Text>
              <Text style={[styles.savingsSub, { color: t.textMuted }]} numberOfLines={1} ellipsizeMode="tail">
                {redeemedCount} {redeemedCount === 1 ? 'redemption' : 'redemptions'} • View breakdown
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
          </ScalePressable>

          {/* 3D Infinite Rotating Spotlight Deal Carousel */}
          {spotlightItems.length > 0 ? (
            <View style={styles.spotlightCarouselWrap}>
              <Animated.FlatList
                ref={spotlightListRef}
                horizontal
                data={loopedSpotlights}
                keyExtractor={item => item._loopKey}
                showsHorizontalScrollIndicator={false}
                snapToInterval={spotlightSnapInterval}
                snapToAlignment="start"
                decelerationRate="fast"
                scrollEventThrottle={16}
                contentContainerStyle={{ paddingHorizontal: spotlightSideInset }}
                ItemSeparatorComponent={() => <View style={{ width: spotlightGap }} />}
                getItemLayout={(_data, index) => ({
                  length: spotlightSnapInterval,
                  offset: spotlightSnapInterval * index,
                  index,
                })}
                onScroll={Animated.event(
                  [{ nativeEvent: { contentOffset: { x: spotlightScrollX } } }],
                  { useNativeDriver: true },
                )}
                onScrollBeginDrag={() => {
                  spotlightPausedRef.current = true;
                  if (wrapTimerRef.current) {
                    clearTimeout(wrapTimerRef.current);
                    wrapTimerRef.current = null;
                  }
                }}
                onScrollEndDrag={e => {
                  const vx = Math.abs(e?.nativeEvent?.velocity?.x || 0);
                  if (vx < 0.05) {
                    spotlightPausedRef.current = false;
                  }
                }}
                onMomentumScrollEnd={e => {
                  if (wrapTimerRef.current) {
                    clearTimeout(wrapTimerRef.current);
                    wrapTimerRef.current = null;
                  }
                  if (!isLooping) return;
                  const x = e?.nativeEvent?.contentOffset?.x || 0;
                  const idx = Math.round(x / spotlightSnapInterval);
                  if (idx <= 0) {
                    const target = spotlightItems.length;
                    loopIdxRef.current = target;
                    spotlightListRef.current?.scrollToOffset({
                      offset: target * spotlightSnapInterval,
                      animated: false,
                    });
                    spotlightScrollX.setValue(target * spotlightSnapInterval);
                  } else if (idx >= spotlightItems.length + 1) {
                    loopIdxRef.current = 1;
                    spotlightListRef.current?.scrollToOffset({
                      offset: spotlightSnapInterval,
                      animated: false,
                    });
                    spotlightScrollX.setValue(spotlightSnapInterval);
                  } else {
                    loopIdxRef.current = idx;
                  }
                  spotlightPausedRef.current = false;
                }}
                renderItem={({ item, index }) => {
                  const discountText =
                    item?.discount_type === 'percentage'
                      ? `${item.discount_value}% OFF`
                      : item?.discount_value
                      ? `${formatCurrency(item.discount_value)} OFF`
                      : 'DEAL';
                  const centerOffset = index * spotlightSnapInterval;
                  const inputRange = [
                    centerOffset - spotlightSnapInterval,
                    centerOffset,
                    centerOffset + spotlightSnapInterval,
                  ];
                  const scale = spotlightScrollX.interpolate({
                    inputRange,
                    outputRange: [0.92, 1, 0.92],
                    extrapolate: 'clamp',
                  });
                  const opacity = spotlightScrollX.interpolate({
                    inputRange,
                    outputRange: [0.8, 1, 0.8],
                    extrapolate: 'clamp',
                  });
                  const rotateY = spotlightScrollX.interpolate({
                    inputRange,
                    outputRange: ['7deg', '0deg', '-7deg'],
                    extrapolate: 'clamp',
                  });
                  const translateY = spotlightScrollX.interpolate({
                    inputRange,
                    outputRange: [6, 0, 6],
                    extrapolate: 'clamp',
                  });

                  return (
                    <Animated.View
                      style={{
                        width: spotlightCardWidth,
                        opacity,
                        transform: [
                          { perspective: 900 },
                          { scale },
                          { rotateY },
                          { translateY },
                        ],
                      }}>
                      <ScalePressable
                        scaleTo={0.98}
                        style={[
                          styles.spotlightCard,
                          { backgroundColor: t.surface, borderColor: t.border },
                        ]}
                        onPress={() => openOffer(item)}>
                        <View style={[styles.spotlightImgWrap, { backgroundColor: t.surfaceLight }]}>
                          <FadeImage
                            source={{ uri: getOfferImageUri(item) }}
                            style={styles.spotlightImg}
                            resizeMode="cover"
                          />
                          <View style={styles.spotlightTag}>
                            <Text style={styles.spotlightTagText}>FEATURED</Text>
                          </View>
                          <View style={styles.spotlightDiscount}>
                            <Text style={styles.spotlightDiscountText}>{discountText}</Text>
                          </View>
                        </View>

                        <View style={[styles.spotlightBody, { backgroundColor: t.surface }]}>
                          <Text style={[styles.spotlightTitle, { color: t.textWhite }]} numberOfLines={2} ellipsizeMode="tail">
                            {item.title}
                          </Text>
                          <Text style={[styles.spotlightMerchant, { color: t.textMuted }]} numberOfLines={1} ellipsizeMode="tail">
                            {item.business_name}
                            {item.distance_km !== null && item.distance_km !== undefined
                              ? ` • ${item.distance_km} km`
                              : ''}
                          </Text>
                          <View style={[styles.spotlightFooter, { borderTopColor: t.border }]}>
                            <View style={styles.spotlightFooterMeta}>
                              <Text style={[styles.spotlightMeta, { color: t.textMuted }]} numberOfLines={1}>
                                Min. bill {formatCurrency(item.min_purchase || 0)}
                              </Text>
                            </View>
                            <View style={[styles.claimBtn, { backgroundColor: t.surface, borderColor: t.gold }]}>
                              <Text style={[styles.claimBtnText, { color: t.gold }]}>SAVE COUPON</Text>
                            </View>
                          </View>
                        </View>
                      </ScalePressable>
                    </Animated.View>
                  );
                }}
              />
              {spotlightItems.length > 1 ? (() => {
                const count = spotlightItems.length;
                const dotStep = 14;
                const inputRange = Array.from({ length: count + 2 }, (_, k) => k * spotlightSnapInterval);
                const outputRange = [
                  (count - 1) * dotStep,
                  ...Array.from({ length: count }, (_, k) => k * dotStep),
                  0,
                ];
                const pillTranslateX = spotlightScrollX.interpolate({
                  inputRange,
                  outputRange,
                  extrapolate: 'clamp',
                });
                return (
                  <View style={styles.dotsRow}>
                    <View style={[styles.dotsTrack, { width: count * dotStep }]}>
                      {spotlightItems.map(it => (
                        <View key={`dot-${it.id}`} style={styles.dotSlot}>
                          <View style={[styles.dot, { backgroundColor: t.border }]} />
                        </View>
                      ))}
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.dotActivePill,
                          {
                            backgroundColor: t.gold,
                            transform: [{ translateX: pillTranslateX }],
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })() : null}
            </View>
          ) : home_loaded ? (
            <EmptyState
              icon="location-outline"
              title="No Deals in This Area Yet"
              subtitle="Try switching cities or explore all local businesses."
            />
          ) : null}

          {/* Hot Deals With Images */}
          {hotDeals.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Hot Deals Near You</Text>
                <TouchableOpacity onPress={() => props.navigation.navigate('ExploreTab')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                bounces
                decelerationRate="normal"
                nestedScrollEnabled
                data={hotDeals.slice(0, 6)}
                keyExtractor={item => `hot-${item.id}`}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => (
                  <OfferCard item={item} compact onPress={openOffer} />
                )}
              />
            </View>
          ) : null}

          {/* Popular Local Stores With Images */}
          {topMerchants.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Neighborhood Favorites</Text>
                <TouchableOpacity onPress={() => props.navigation.navigate('ExploreTab')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                bounces
                decelerationRate="normal"
                nestedScrollEnabled
                data={topMerchants.slice(0, 6)}
                keyExtractor={item => `store-${item.id}`}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => (
                  <MerchantCard item={item} compact onPress={openMerchant} />
                )}
              />
            </View>
          ) : null}

          {/* Trending Right Now (Vertical List) */}
          {trendingDeals.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Trending Right Now</Text>
                <TouchableOpacity onPress={() => props.navigation.navigate('ExploreTab')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.verticalListWrap}>
                {trendingDeals.map(item => {
                  const discountLabel =
                    item?.discount_type === 'percentage'
                      ? `${item.discount_value}% OFF`
                      : item?.discount_value
                      ? `${formatCurrency(item.discount_value)} OFF`
                      : 'DEAL';
                  return (
                    <ScalePressable
                      key={`trend-${item.id}`}
                      scaleTo={0.98}
                      style={[
                        styles.verticalDealRow,
                        { backgroundColor: t.surface, borderColor: t.border },
                      ]}
                      onPress={() => openOffer(item)}>
                      <FadeImage
                        source={{ uri: getOfferImageUri(item) }}
                        style={styles.verticalDealThumb}
                        resizeMode="cover"
                      />
                      <View style={styles.verticalDealBody}>
                        <View style={[styles.verticalDealBadge, { backgroundColor: t.goldFaint }]}>
                          <Text style={[styles.verticalDealBadgeText, { color: t.gold }]}>{discountLabel}</Text>
                        </View>
                        <Text style={[styles.verticalDealTitle, { color: t.textWhite }]} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={[styles.verticalDealMeta, { color: t.textMuted }]} numberOfLines={1}>
                          {item.business_name}
                          {item.distance_km !== null && item.distance_km !== undefined
                            ? ` • ${item.distance_km} km`
                            : ''}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={t.textMuted} />
                    </ScalePressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Picked For You (Vertical Cards) */}
          {recommendedDeals.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Handpicked For You</Text>
                <TouchableOpacity onPress={() => props.navigation.navigate('ExploreTab')}>
                  <Text style={styles.seeAll}>More</Text>
                </TouchableOpacity>
              </View>
              {recommendedDeals.map(item => (
                <OfferCard key={`rec-${item.id}`} item={item} onPress={openOffer} />
              ))}
            </View>
          ) : null}

          {/* Top Brand Offers (Vertical List) */}
          {brandDeals.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Online Brand Offers</Text>
                <TouchableOpacity onPress={() => props.navigation.navigate('ExploreTab')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.verticalListWrap}>
                {brandDeals.map(brand => (
                  <ScalePressable
                    key={`brand-${brand.id}`}
                    scaleTo={0.97}
                    style={[
                      styles.brandRowCard,
                      { backgroundColor: t.surface, borderColor: t.border },
                    ]}
                    onPress={() =>
                      props.navigation.navigate('BrandOfferDetailsScreen', { brandOffer: brand })
                    }>
                    <View style={[styles.brandIconCircle, { backgroundColor: t.goldFaint }]}>
                      <LocaljiIcon name="offers" size={18} />
                    </View>
                    <View style={styles.verticalDealBody}>
                      <Text style={[styles.brandName, { color: t.gold }]}>{brand.brand_name}</Text>
                      <Text style={[styles.verticalDealTitle, { color: t.textWhite }]} numberOfLines={1}>
                        {brand.title}
                      </Text>
                    </View>
                    {brand.coupon_code ? (
                      <View style={[styles.brandCodePill, { backgroundColor: t.goldFaint, borderColor: t.gold }]}>
                        <Text style={[styles.brandCodeText, { color: t.gold }]}>{brand.coupon_code}</Text>
                      </View>
                    ) : null}
                  </ScalePressable>
                ))}
              </View>
            </View>
          ) : null}

          {/* Freshly Added Deals (Vertical 2-Column Grid) */}
          {recentDeals.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: t.textWhite }]}>Just Dropped Nearby</Text>
                <TouchableOpacity onPress={() => props.navigation.navigate('ExploreTab')}>
                  <Text style={styles.seeAll}>Browse</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.recentGrid}>
                {recentDeals.map(item => {
                  const discountLabel =
                    item?.discount_type === 'percentage'
                      ? `${item.discount_value}% OFF`
                      : item?.discount_value
                      ? `${formatCurrency(item.discount_value)} OFF`
                      : 'DEAL';
                  return (
                    <ScalePressable
                      key={`recent-${item.id}`}
                      scaleTo={0.97}
                      style={[
                        styles.recentCard,
                        { backgroundColor: t.surface, borderColor: t.border },
                      ]}
                      onPress={() => openOffer(item)}>
                      <FadeImage
                        source={{ uri: getOfferImageUri(item) }}
                        style={styles.recentImg}
                        resizeMode="cover"
                      />
                      <View style={styles.recentBody}>
                        <Text style={[styles.recentDiscount, { color: t.gold }]}>{discountLabel}</Text>
                        <Text style={[styles.recentTitle, { color: t.textWhite }]} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={[styles.recentMeta, { color: t.textMuted }]} numberOfLines={1}>
                          {item.business_name}
                        </Text>
                      </View>
                    </ScalePressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Bottom Explore CTA */}
          <ScalePressable
            haptic
            scaleTo={0.97}
            style={[
              styles.exploreCtaCard,
              { backgroundColor: t.surface, borderColor: t.border },
            ]}
            onPress={() => props.navigation.navigate('ExploreTab')}>
            <View style={[styles.exploreCtaIcon, { backgroundColor: t.goldFaint }]}>
              <LocaljiIcon name="explore" size={20} />
            </View>
            <View style={styles.savingsTextWrap}>
              <Text style={[styles.exploreCtaTitle, { color: t.textWhite }]} numberOfLines={1} ellipsizeMode="tail">
                Browse all local offers
              </Text>
              <Text style={[styles.exploreCtaSub, { color: t.textMuted }]} numberOfLines={1} ellipsizeMode="tail">
                Filter by category, distance, and discount
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color={t.gold} />
          </ScalePressable>
          </Animated.ScrollView>
        </View>
      )}
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
  },
  stickyTop: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9EB',
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 10,
  },
  topLogo: {
    width: 40,
    height: 30,
  },
  greetingWrap: { flex: 1, flexShrink: 1 },
  greeting: {
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '900',
    color: '#02060C',
    letterSpacing: -0.4,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  locationText: {
    fontFamily: fonts.medium,
    flexShrink: 1,
    color: '#3E4152',
    fontSize: 12,
    fontWeight: '700',
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEFBF3',
    borderWidth: 1,
    borderColor: '#C6F0D8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  savedPillText: {
    fontFamily: fonts.heading,
    color: '#1BA672',
    fontSize: 12,
    fontWeight: '800',
  },
  notifBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#FFF7F2',
    borderWidth: 1,
    borderColor: '#FFE4D1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FF6200',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  profileAvatarImg: {
    width: 36,
    height: 36,
  },
  profileAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EBECEF',
  },
  searchPlaceholder: {
    flexShrink: 1,
    color: '#686B78',
    fontSize: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  quickResultsCard: {
    marginHorizontal: 16,
    marginTop: -6,
    marginBottom: 14,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  quickResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  quickResultTextWrap: {
    flex: 1,
    flexShrink: 1,
  },
  quickResultTitle: {
    fontFamily: fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  quickResultSub: {
    fontSize: 12,
    marginTop: 2,
  },
  quickResultBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  quickResultBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  quickResultEmpty: {
    fontSize: 13,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
  },
  quickResultsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  quickResultsFooterText: {
    fontFamily: fonts.heading,
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  categorySection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EBECEF',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  categoryCell: {
    width: '24%',
    alignItems: 'center',
  },
  categoryTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#EBECEF',
    padding: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryIcon: {
    width: '100%',
    height: '100%',
  },
  categoryLabel: {
    marginTop: 5,
    fontSize: 10.5,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  feedWrap: {
    flex: 1,
    position: 'relative',
  },
  locationPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  quickResultsCardSticky: {
    marginHorizontal: 0,
    marginTop: 8,
    marginBottom: 0,
  },
  compactStickyBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E9E9EB',
    shadowColor: '#02060C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },
  compactSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  compactCatScroll: {
    paddingTop: 8,
    gap: 8,
  },
  compactCatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
  },
  compactCatText: {
    fontFamily: fonts.heading,
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    paddingTop: 14,
    paddingBottom: 110,
  },
  savingsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EBECEF',
  },
  savingsIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EEFBF3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savingsTextWrap: { flex: 1, flexShrink: 1 },
  savingsTitle: {
    fontFamily: fonts.display,
    fontSize: 15,
    fontWeight: '800',
    color: '#02060C',
  },
  savingsSub: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: '#686B78',
    marginTop: 2,
  },
  spotlightCarouselWrap: {
    marginBottom: 4,
  },
  spotlightListContent: {
    paddingHorizontal: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  dotsTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    height: 10,
  },
  dotSlot: {
    width: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
  },
  dotActivePill: {
    position: 'absolute',
    left: -1,
    width: 16,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF6200',
  },
  spotlightCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E5D8',
    overflow: 'hidden',
  },
  spotlightImgWrap: {
    height: 156,
    width: '100%',
    backgroundColor: '#F3F4F6',
  },
  spotlightImg: {
    width: '100%',
    height: '100%',
  },
  spotlightTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(2, 6, 12, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  spotlightTagText: {
    fontFamily: fonts.heading,
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  spotlightDiscount: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FC8019',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  spotlightDiscountText: {
    fontFamily: fonts.display,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  spotlightBody: {
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  spotlightTitle: {
    fontFamily: fonts.display,
    fontSize: 17,
    fontWeight: '800',
    color: '#02060C',
    lineHeight: 23,
  },
  spotlightMerchant: {
    fontSize: 13,
    fontWeight: '600',
    color: '#686B78',
    marginTop: 3,
  },
  spotlightFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E9E9EB',
  },
  spotlightFooterMeta: {
    flex: 1,
    flexShrink: 1,
  },
  spotlightMeta: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  spotlightLeft: {
    fontSize: 12,
    color: '#16A34A',
    fontWeight: '700',
    marginTop: 2,
  },
  claimBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FF6200',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 10,
  },
  claimBtnText: {
    color: '#FF6200',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  sectionBlock: {
    marginTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '900',
    color: '#14151A',
    letterSpacing: -0.3,
  },
  seeAll: {
    fontFamily: fonts.heading,
    fontSize: 13,
    fontWeight: '800',
    color: '#FF5A00',
  },
  horizontalList: {
    paddingHorizontal: 16,
  },
  verticalListWrap: {
    paddingHorizontal: 16,
    gap: 10,
  },
  verticalDealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  verticalDealThumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  verticalDealBody: {
    flex: 1,
  },
  verticalDealBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF5EE',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginBottom: 4,
  },
  verticalDealBadgeText: {
    color: '#FF6200',
    fontSize: 10,
    fontWeight: '800',
  },
  verticalDealTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#14151A',
  },
  verticalDealMeta: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  brandRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EBECEF',
  },
  brandIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFF5EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontFamily: fonts.heading,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FC8019',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  brandCodePill: {
    backgroundColor: '#FFF5EC',
    borderWidth: 1,
    borderColor: '#FC8019',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  brandCodeText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    fontWeight: '800',
    color: '#FC8019',
  },
  recentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    rowGap: 12,
  },
  recentCard: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3E5D8',
    overflow: 'hidden',
  },
  recentImg: {
    width: '100%',
    height: 98,
    backgroundColor: '#F3F4F6',
  },
  recentBody: {
    padding: 10,
  },
  recentDiscount: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FF6200',
    marginBottom: 3,
  },
  recentTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#14151A',
    lineHeight: 17,
  },
  recentMeta: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 4,
  },
  exploreCtaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBECEF',
    marginHorizontal: 16,
    marginTop: 22,
    padding: 14,
    borderRadius: 16,
  },
  exploreCtaIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF5EC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exploreCtaTitle: {
    fontFamily: fonts.display,
    fontSize: 15,
    fontWeight: '800',
    color: '#02060C',
  },
  exploreCtaSub: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: '#686B78',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 34,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#14151A',
    fontSize: 18,
    fontWeight: '800',
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF6200',
    paddingVertical: 14,
    borderRadius: 12,
  },
  gpsBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  orLabel: {
    color: '#6B7280',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
    marginVertical: 14,
  },
  dropdown: {
    height: 48,
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: '#F9FAFB',
  },
  dropdownPlaceholder: { color: '#9CA3AF', fontSize: 14 },
  dropdownSelected: { color: '#14151A', fontSize: 14, fontWeight: '600' },
  dropdownSearch: { color: '#14151A', fontSize: 14, borderRadius: 10 },
  dropdownContainer: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    borderRadius: 12,
  },
  dropdownItem: { color: '#14151A', fontSize: 14 },
});
