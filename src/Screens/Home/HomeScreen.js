import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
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
import { useFocusEffect } from '@react-navigation/native';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import OfferCard from '../../Component/OfferCard';
import MerchantCard from '../../Component/MerchantCard';
import Loader from '../../Component/Loader';
import HomeSkeleton from '../../Component/HomeSkeleton';
import EmptyState from '../../Component/EmptyState';
import ScalePressable from '../../Component/ScalePressable';
import FadeImage from '../../Component/FadeImage';
import { triggerLightImpact } from '../../Utils/haptics';
import colors from '../../Utils/colors';
import { getCategoryIconSource, getOfferImageUri } from '../../Utils/media';
import { formatCurrency } from '../../Utils/validation';

const HomeScreen = props => {
  const { user_info } = useLoginContext();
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
  const { FetchHomeFeed, home_feed, home_loading } = useOfferContext();

  const [refreshing, setRefreshing] = useState(false);
  const [compactVisible, setCompactVisible] = useState(false);
  const [categoryBottomY, setCategoryBottomY] = useState(190);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const scrollY = useRef(new Animated.Value(0)).current;
  const spotlightScrollX = useRef(new Animated.Value(0)).current;
  const compactVisibleRef = useRef(false);
  const compactThreshold = Math.max(140, categoryBottomY - 24);
  const spotlightListRef = useRef(null);
  const spotlightPausedRef = useRef(false);
  const loopIdxRef = useRef(1);
  const spotlightIndexRef = useRef(0);

  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      if (value >= compactThreshold && !compactVisibleRef.current) {
        compactVisibleRef.current = true;
        setCompactVisible(true);
      } else if (value < compactThreshold && compactVisibleRef.current) {
        compactVisibleRef.current = false;
        setCompactVisible(false);
      }
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, compactThreshold]);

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

  const spotlightItems = (
    home_feed?.featured?.length ? home_feed.featured : home_feed?.nearby || []
  ).slice(0, 5);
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
      setSpotlightIndex(0);
      loopIdxRef.current = 0;
      spotlightScrollX.setValue(0);
      return;
    }
    loopIdxRef.current = 1;
    setSpotlightIndex(0);
    const initTimer = setTimeout(() => {
      spotlightListRef.current?.scrollToOffset({
        offset: spotlightSnapInterval,
        animated: false,
      });
      spotlightScrollX.setValue(spotlightSnapInterval);
    }, 50);

    const scrollListenerId = spotlightScrollX.addListener(({ value }) => {
      const rawIdx = Math.round(value / spotlightSnapInterval);
      let realIdx = rawIdx - 1;
      if (rawIdx <= 0) {
        realIdx = spotlightItems.length - 1;
      } else if (rawIdx >= spotlightItems.length + 1) {
        realIdx = 0;
      }
      realIdx = Math.max(0, Math.min(realIdx, spotlightItems.length - 1));
      if (realIdx !== spotlightIndexRef.current) {
        spotlightIndexRef.current = realIdx;
        setSpotlightIndex(realIdx);
      }
    });

    const timer = setInterval(() => {
      if (spotlightPausedRef.current) return;
      const nextLoopIdx = loopIdxRef.current + 1;
      loopIdxRef.current = nextLoopIdx;
      spotlightListRef.current?.scrollToOffset({
        offset: nextLoopIdx * spotlightSnapInterval,
        animated: true,
      });
      if (nextLoopIdx >= spotlightItems.length + 1) {
        setTimeout(() => {
          loopIdxRef.current = 1;
          spotlightListRef.current?.scrollToOffset({
            offset: spotlightSnapInterval,
            animated: false,
          });
        }, 380);
      }
    }, 4000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
      spotlightScrollX.removeListener(scrollListenerId);
    };
  }, [isLooping, spotlightItems.length, spotlightSnapInterval, spotlightScrollX]);

  const hotDeals = (home_feed?.nearby || home_feed?.featured || []).filter(
    d => !spotlightItems[0] || d.id !== spotlightItems[0].id,
  );
  const topMerchants = home_feed?.popular_merchants || [];
  const trendingDeals = (home_feed?.trending || []).slice(0, 5);
  const recommendedDeals = (home_feed?.recommended || []).slice(0, 4);
  const recentDeals = (home_feed?.recent || []).slice(0, 4);
  const brandDeals = (home_feed?.brand_offers || []).slice(0, 4);
  const topCategories = (categories_array || []).slice(0, 8);
  const totalSaved = Math.round(user_info?.stats?.total_saved || 0);
  const redeemedCount = user_info?.stats?.coupons_redeemed || 0;

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* Sticky Top Header + Search + Collapsing Categories */}
      <View style={styles.stickyTop}>
        <View style={styles.headerRow}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.topLogo}
            resizeMode="contain"
          />
          <View style={styles.greetingWrap}>
            <Text style={styles.greeting} numberOfLines={1}>
              Hello, {user_info?.name?.split(' ')[0] || 'Explorer'}
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.locationPill}
              disabled={gps_loading}
              onPress={() => DetectAndPinpointCity(true)}>
              <Ionicons name="location" size={13} color="#FF6200" />
              <Text style={styles.locationText} numberOfLines={1}>
                {gps_loading ? 'Detecting...' : selected_location?.city || 'Detecting...'}
              </Text>
              <Ionicons name="refresh" size={12} color="#FF6200" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.savedPill}
            onPress={() => props.navigation.navigate('SavingsScreen')}>
            <Ionicons name="wallet-outline" size={14} color="#FF6200" />
            <Text style={styles.savedPillText} numberOfLines={1}>
              ₹{totalSaved}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.notifBtn}
            onPress={() => props.navigation.navigate('NotificationsScreen')}>
            <Ionicons name="notifications-outline" size={19} color="#1A1512" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.profileBtn}
            onPress={() => props.navigation.navigate('ProfileScreen')}>
            {user_info?.avatar_url ? (
              <Image source={{ uri: user_info.avatar_url }} style={styles.profileAvatarImg} />
            ) : (
              <Text style={styles.profileAvatarText}>
                {(user_info?.name || 'U').charAt(0).toUpperCase()}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Sticky Search Bar */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.searchBar}
          onPress={() => props.navigation.navigate('ExploreTab')}>
          <Ionicons name="search" size={18} color="#FF6200" />
          <Text style={styles.searchPlaceholder} numberOfLines={1}>
            Search deals, stores, cafes...
          </Text>
        </TouchableOpacity>
      </View>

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
      ) : home_loading && !refreshing && !home_feed ? (
        <HomeSkeleton />
      ) : home_loading && !refreshing ? (
        <Loader />
      ) : (
        <View style={styles.feedWrap}>
          {topCategories.length > 0 ? (
            <Animated.View
              pointerEvents={compactVisible ? 'auto' : 'none'}
              style={[
                styles.compactStickyBar,
                {
                  elevation: compactVisible ? 4 : 0,
                  opacity: scrollY.interpolate({
                    inputRange: [compactThreshold - 24, compactThreshold],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      translateY: scrollY.interpolate({
                        inputRange: [compactThreshold - 24, compactThreshold],
                        outputRange: [-10, 0],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}>
              <View style={styles.categoryRowCompact}>
                {topCategories.map(cat => {
                  const iconSource = getCategoryIconSource(cat.name);
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      activeOpacity={0.8}
                      style={styles.categoryTileCompact}
                      onPress={() => {
                        triggerLightImpact();
                        props.navigation.navigate('ExploreTab', { categoryId: cat.id });
                      }}>
                      {iconSource ? (
                        <Image
                          source={iconSource}
                          style={styles.categoryIcon}
                          resizeMode="contain"
                        />
                      ) : (
                        <Ionicons
                          name={cat.icon || 'pricetag-outline'}
                          size={18}
                          color="#FF6200"
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Animated.View>
          ) : null}

          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            overScrollMode="never"
            decelerationRate="normal"
            scrollEventThrottle={16}
            nestedScrollEnabled
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true },
            )}
            contentContainerStyle={styles.scrollContent}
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
              style={styles.categorySection}
              onLayout={e => {
                const { y, height } = e.nativeEvent.layout;
                const bottom = Math.round(y + height);
                if (bottom > 100 && Math.abs(bottom - categoryBottomY) > 4) {
                  setCategoryBottomY(bottom);
                }
              }}>
              <View style={styles.categoryGrid}>
                {topCategories.map(cat => {
                  const iconSource = getCategoryIconSource(cat.name);
                  return (
                    <View key={cat.id} style={styles.categoryCell}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        style={styles.categoryTile}
                        onPress={() =>
                          props.navigation.navigate('ExploreTab', { categoryId: cat.id })
                        }>
                        {iconSource ? (
                          <Image
                            source={iconSource}
                            style={styles.categoryIcon}
                            resizeMode="contain"
                          />
                        ) : (
                          <Ionicons
                            name={cat.icon || 'pricetag-outline'}
                            size={22}
                            color="#FF6200"
                          />
                        )}
                      </TouchableOpacity>
                      <Text style={styles.categoryLabel} numberOfLines={1}>
                        {cat.name}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
          {/* Savings Summary Card (Replaces removed Savings Tab) */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.savingsBanner}
            onPress={() => props.navigation.navigate('SavingsScreen')}>
            <View style={styles.savingsIconBox}>
              <Ionicons name="cash-outline" size={20} color="#FF6200" />
            </View>
            <View style={styles.savingsTextWrap}>
              <Text style={styles.savingsTitle}>
                Total Saved: {formatCurrency(totalSaved)}
              </Text>
              <Text style={styles.savingsSub}>
                {redeemedCount} {redeemedCount === 1 ? 'coupon' : 'coupons'} redeemed • Tap for breakdown
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6E6259" />
          </TouchableOpacity>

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
                }}
                onMomentumScrollEnd={e => {
                  if (!isLooping) return;
                  const x = e?.nativeEvent?.contentOffset?.x || 0;
                  const idx = Math.round(x / spotlightSnapInterval);
                  if (idx <= 0) {
                    const target = spotlightItems.length;
                    loopIdxRef.current = target;
                    setSpotlightIndex(spotlightItems.length - 1);
                    spotlightListRef.current?.scrollToOffset({
                      offset: target * spotlightSnapInterval,
                      animated: false,
                    });
                  } else if (idx >= spotlightItems.length + 1) {
                    loopIdxRef.current = 1;
                    setSpotlightIndex(0);
                    spotlightListRef.current?.scrollToOffset({
                      offset: spotlightSnapInterval,
                      animated: false,
                    });
                  } else {
                    loopIdxRef.current = idx;
                    setSpotlightIndex(idx - 1);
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
                        style={styles.spotlightCard}
                        onPress={() => openOffer(item)}>
                        <View style={styles.spotlightImgWrap}>
                          <FadeImage
                            source={{ uri: getOfferImageUri(item) }}
                            style={styles.spotlightImg}
                            resizeMode="cover"
                          />
                          <View style={styles.spotlightTag}>
                            <Text style={styles.spotlightTagText}>SPOTLIGHT</Text>
                          </View>
                          <View style={styles.spotlightDiscount}>
                            <Text style={styles.spotlightDiscountText}>{discountText}</Text>
                          </View>
                        </View>

                        <View style={styles.spotlightBody}>
                          <Text style={styles.spotlightTitle} numberOfLines={2}>
                            {item.title}
                          </Text>
                          <Text style={styles.spotlightMerchant} numberOfLines={1}>
                            {item.business_name}
                            {item.distance_km !== null && item.distance_km !== undefined
                              ? ` • ${item.distance_km} km away`
                              : ''}
                          </Text>
                          <View style={styles.spotlightFooter}>
                            <View>
                              <Text style={styles.spotlightMeta}>
                                Min spend {formatCurrency(item.min_purchase || 0)}
                              </Text>
                              {item.remaining_coupons !== undefined ? (
                                <Text style={styles.spotlightLeft}>
                                  {item.remaining_coupons} left
                                </Text>
                              ) : null}
                            </View>
                            <View style={styles.claimBtn}>
                              <Text style={styles.claimBtnText}>CLAIM</Text>
                            </View>
                          </View>
                        </View>
                      </ScalePressable>
                    </Animated.View>
                  );
                }}
              />
              {spotlightItems.length > 1 ? (
                <View style={styles.dotsRow}>
                  {spotlightItems.map((it, idx) => (
                    <View
                      key={`dot-${it.id}`}
                      style={[styles.dot, idx === spotlightIndex && styles.dotActive]}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          ) : (
            <EmptyState
              icon="location-outline"
              title="No Deals in This Area Yet"
              subtitle="Try switching cities or explore all local businesses."
            />
          )}

          {/* Hot Deals With Images */}
          {hotDeals.length > 0 ? (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Hot Deals Near You</Text>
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
                <Text style={styles.sectionTitle}>Popular Local Stores</Text>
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
                <Text style={styles.sectionTitle}>Trending Right Now</Text>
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
                      style={styles.verticalDealRow}
                      onPress={() => openOffer(item)}>
                      <FadeImage
                        source={{ uri: getOfferImageUri(item) }}
                        style={styles.verticalDealThumb}
                        resizeMode="cover"
                      />
                      <View style={styles.verticalDealBody}>
                        <View style={styles.verticalDealBadge}>
                          <Text style={styles.verticalDealBadgeText}>{discountLabel}</Text>
                        </View>
                        <Text style={styles.verticalDealTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.verticalDealMeta} numberOfLines={1}>
                          {item.business_name}
                          {item.distance_km !== null && item.distance_km !== undefined
                            ? ` • ${item.distance_km} km`
                            : ''}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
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
                <Text style={styles.sectionTitle}>Picked For You</Text>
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
                <Text style={styles.sectionTitle}>Online Brand Deals</Text>
                <TouchableOpacity onPress={() => props.navigation.navigate('ExploreTab')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.verticalListWrap}>
                {brandDeals.map(brand => (
                  <ScalePressable
                    key={`brand-${brand.id}`}
                    scaleTo={0.98}
                    style={styles.brandRowCard}
                    onPress={() =>
                      props.navigation.navigate('BrandOfferDetailsScreen', { offer: brand })
                    }>
                    <View style={styles.brandIconCircle}>
                      <Ionicons name="pricetag" size={18} color="#FF6200" />
                    </View>
                    <View style={styles.verticalDealBody}>
                      <Text style={styles.brandName}>{brand.brand_name}</Text>
                      <Text style={styles.verticalDealTitle} numberOfLines={1}>
                        {brand.title}
                      </Text>
                    </View>
                    {brand.coupon_code ? (
                      <View style={styles.brandCodePill}>
                        <Text style={styles.brandCodeText}>{brand.coupon_code}</Text>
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
                <Text style={styles.sectionTitle}>Freshly Added</Text>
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
                      style={styles.recentCard}
                      onPress={() => openOffer(item)}>
                      <FadeImage
                        source={{ uri: getOfferImageUri(item) }}
                        style={styles.recentImg}
                        resizeMode="cover"
                      />
                      <View style={styles.recentBody}>
                        <Text style={styles.recentDiscount}>{discountLabel}</Text>
                        <Text style={styles.recentTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={styles.recentMeta} numberOfLines={1}>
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
            scaleTo={0.98}
            style={styles.exploreCtaCard}
            onPress={() => props.navigation.navigate('ExploreTab')}>
            <Ionicons name="compass-outline" size={22} color="#FF6200" />
            <View style={styles.savingsTextWrap}>
              <Text style={styles.savingsTitle}>Explore All Local Deals</Text>
              <Text style={styles.savingsSub}>
                Filter by category, distance, and biggest discounts
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color="#FF6200" />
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
    backgroundColor: '#FFFFFF',
  },
  stickyTop: {
    backgroundColor: '#FFFFFF',
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EAECEF',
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
  greetingWrap: { flex: 1 },
  greeting: {
    fontSize: 18,
    fontWeight: '900',
    color: '#14151A',
    letterSpacing: -0.3,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  locationText: {
    flexShrink: 1,
    color: '#FF6200',
    fontSize: 12,
    fontWeight: '700',
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF3EB',
    borderWidth: 1,
    borderColor: '#FFD8BF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  savedPillText: {
    color: '#FF6200',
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
    backgroundColor: '#FFF9F4',
    marginHorizontal: 16,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  searchPlaceholder: {
    flexShrink: 1,
    color: '#6B7280',
    fontSize: 14,
  },
  categorySection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3E5D8',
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
    backgroundColor: '#FFF6F0',
    borderWidth: 1,
    borderColor: '#FFE4D1',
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
  compactStickyBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EAECEF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  categoryRowCompact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryTileCompact: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFF6F0',
    borderWidth: 1,
    borderColor: '#FFE4D1',
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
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
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  savingsIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFF3EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savingsTextWrap: { flex: 1 },
  savingsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#14151A',
  },
  savingsSub: {
    fontSize: 12,
    color: '#6B7280',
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
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
  },
  dotActive: {
    width: 18,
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
    backgroundColor: 'rgba(20, 21, 26, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  spotlightTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  spotlightDiscount: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FF6200',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  spotlightDiscountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  spotlightBody: {
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  spotlightTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#14151A',
    lineHeight: 24,
  },
  spotlightMerchant: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 3,
  },
  spotlightFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F3F5',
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
    fontSize: 17,
    fontWeight: '800',
    color: '#14151A',
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF6200',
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
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  brandIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFF5EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FF6200',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  brandCodePill: {
    backgroundColor: '#FFF5EE',
    borderWidth: 1,
    borderColor: '#FFE0C8',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  brandCodeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FF6200',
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
    backgroundColor: '#FFF7F2',
    borderWidth: 1,
    borderColor: '#FFE0C8',
    marginHorizontal: 16,
    marginTop: 22,
    padding: 14,
    borderRadius: 14,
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
