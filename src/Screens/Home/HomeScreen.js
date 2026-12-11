import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  FlatList,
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
import { Dropdown } from 'react-native-element-dropdown';
import { useFocusEffect } from '@react-navigation/native';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import GlassCard from '../../Component/GlassCard';
import OfferCard from '../../Component/OfferCard';
import MerchantCard from '../../Component/MerchantCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';
import { getOfferImageUri } from '../../Utils/media';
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
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        style={style}>
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
};

const HomeScreen = props => {
  const { user_info } = useLoginContext();
  const {
    categories_array,
    cities_array,
    selected_location,
    gps_loading,
    theme,
    FetchCategories,
    FetchCities,
    SetLocation,
    DetectAndPinpointCity,
  } = useBasicContext();
  const t = theme || colors;
  const { FetchHomeFeed, home_feed, home_loading } = useOfferContext();

  const [refreshing, setRefreshing] = useState(false);
  const [locationModal, setLocationModal] = useState(false);
  const didAutoDetectRef = useRef(false);
  const citySearchTimerRef = useRef(null);

  const handleCitySearch = text => {
    if (citySearchTimerRef.current) {
      clearTimeout(citySearchTimerRef.current);
    }
    citySearchTimerRef.current = setTimeout(() => {
      FetchCities(String(text || '').trim());
    }, 120);
  };

  useEffect(() => {
    if (!didAutoDetectRef.current && selected_location?.mode !== 'manual') {
      didAutoDetectRef.current = true;
      DetectAndPinpointCity(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    await Promise.all([
      FetchCategories(),
      FetchCities(),
      FetchHomeFeed(
        {
          lat: selected_location?.latitude,
          lng: selected_location?.longitude,
          city: selected_location?.city,
        },
        props,
      ),
    ]);
  }, [selected_location]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleUseCurrentLocation = async () => {
    const loc = await DetectAndPinpointCity(true);
    if (loc) {
      setLocationModal(false);
    }
  };

  const handleSelectCity = cityObj => {
    SetLocation({
      city: cityObj.name,
      latitude: cityObj.latitude,
      longitude: cityObj.longitude,
      mode: 'manual',
    });
    setLocationModal(false);
  };

  const openOffer = item => {
    props.navigation.navigate('OfferDetailsScreen', { offerId: item.id, offer: item });
  };

  const openMerchant = item => {
    props.navigation.navigate('MerchantProfileScreen', { merchantId: item.id });
  };

  const spotlight = home_feed?.featured?.[0] || home_feed?.nearby?.[0] || null;
  const spotlightDiscount =
    spotlight?.discount_type === 'percentage'
      ? `${spotlight.discount_value}% OFF`
      : spotlight?.discount_value
      ? `${formatCurrency(spotlight.discount_value)} OFF`
      : 'FEATURED DEAL';

  const hotDeals = (home_feed?.nearby || home_feed?.featured || []).filter(
    d => !spotlight || d.id !== spotlight.id,
  );
  const topMerchants = home_feed?.popular_merchants || [];
  const topCategories = (categories_array || []).slice(0, 8);

  return (
    <LinearGradient
      colors={['#FFFFFF', '#FFFBF6', '#FFF5EB']}
      style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      {/* Subtle Ambient Radial Glow Behind Top Hero */}
      <View pointerEvents="none" style={styles.glowWrap}>
        <Svg width={SCREEN_W} height={280}>
          <Defs>
            <RadialGradient id="homeGlow" cx="50%" cy="45%" rx="52%" ry="50%">
              <Stop offset="0%" stopColor="#FF6B00" stopOpacity="0.14" />
              <Stop offset="60%" stopColor="#FF9E44" stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#FFF5EB" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse
            cx={SCREEN_W / 2}
            cy={135}
            rx={SCREEN_W * 0.48}
            ry={125}
            fill="url(#homeGlow)"
          />
        </Svg>
      </View>

      {/* Sticky Frosted Header */}
      <View style={styles.stickyHeader}>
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
            onPress={() => setLocationModal(true)}>
            <Ionicons name="location" size={13} color="#FF6200" />
            <Text style={styles.locationText} numberOfLines={1}>
              {selected_location?.city || 'Bengaluru'}
            </Text>
            <Ionicons name="chevron-down" size={13} color="#FF6200" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.savedPill}
          onPress={() => props.navigation.navigate('SavingsTab')}>
          <Ionicons name="wallet-outline" size={14} color="#FF6200" />
          <Text style={styles.savedPillText} numberOfLines={1}>
            Saved ₹{Math.round(user_info?.stats?.total_saved || 0)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.notifBtn}
          onPress={() => props.navigation.navigate('NotificationsScreen')}>
          <Ionicons name="notifications-outline" size={20} color="#FF6200" />
        </TouchableOpacity>
      </View>

      {home_loading && !refreshing ? (
        <Loader />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces
          overScrollMode="always"
          decelerationRate="normal"
          scrollEventThrottle={16}
          nestedScrollEnabled
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#FF6200']}
              tintColor="#FF6200"
            />
          }>
          {/* Search Shortcut Glass Pill */}
          <ScalePressable
            style={styles.searchBar}
            onPress={() => props.navigation.navigate('ExploreTab')}>
            <Ionicons name="search" size={18} color="#FF6200" />
            <Text style={styles.searchPlaceholder} numberOfLines={1}>
              Search shops, restaurants, deals or brands...
            </Text>
          </ScalePressable>

          {/* 2 Rows x 4 Columns Large Icon-Only Category Grid */}
          {topCategories.length > 0 ? (
            <View style={styles.categoryGrid}>
              {topCategories.map(cat => (
                <View key={cat.id} style={styles.categoryCell}>
                  <ScalePressable
                    style={styles.categoryTile}
                    onPress={() =>
                      props.navigation.navigate('ExploreTab', { categoryId: cat.id })
                    }>
                    <View style={styles.categoryIconCircle}>
                      <Ionicons
                        name={cat.icon || 'pricetag-outline'}
                        size={26}
                        color="#FF6200"
                      />
                    </View>
                  </ScalePressable>
                </View>
              ))}
            </View>
          ) : null}

          {/* Sculpted Hero Spotlight Card with Cover Image */}
          {spotlight ? (
            <ScalePressable
              style={styles.heroShadowWrap}
              onPress={() => openOffer(spotlight)}>
              <View style={styles.heroCardWrap}>
                <View style={styles.heroImageWrap}>
                  <Image
                    source={{ uri: getOfferImageUri(spotlight) }}
                    style={styles.heroImage}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={['rgba(26, 21, 18, 0.05)', 'rgba(26, 21, 18, 0.55)']}
                    style={styles.heroImageOverlay}
                  />
                  <View style={styles.heroTopBadges}>
                    <View style={styles.heroEyebrowPill}>
                      <Ionicons name="sparkles" size={11} color="#FFFFFF" />
                      <Text style={styles.heroEyebrowText}>SPOTLIGHT NEAR YOU</Text>
                    </View>
                    <View style={styles.heroDiscountBadge}>
                      <Text style={styles.heroDiscountText}>{spotlightDiscount}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.heroBody}>
                  <Text style={styles.heroTitle} numberOfLines={2}>
                    {spotlight.title}
                  </Text>
                  <Text style={styles.heroMerchant} numberOfLines={1}>
                    {spotlight.business_name}
                    {spotlight.distance_km !== null && spotlight.distance_km !== undefined
                      ? ` • ${spotlight.distance_km} km away`
                      : ''}
                  </Text>
                  <View style={styles.heroDetailsRow}>
                    <Text style={styles.heroMetaText}>
                      Min Spend: {formatCurrency(spotlight.min_purchase || 0)}
                    </Text>
                    {spotlight.remaining_coupons !== undefined ? (
                      <Text style={styles.heroRemaining}>
                        {spotlight.remaining_coupons} coupons left
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.heroFooter}>
                    <View style={styles.heroCtaPill}>
                      <Text style={styles.heroCtaText}>Claim Deal Now</Text>
                      <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                    </View>
                  </View>
                </View>
              </View>
            </ScalePressable>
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
                  <Text style={styles.seeAll}>See All</Text>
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
                  <Text style={styles.seeAll}>Browse</Text>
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

          {/* Bento Glass Quick-Action Tiles */}
          <View style={styles.bentoGrid}>
            <View style={styles.bentoCol}>
              <ScalePressable onPress={() => props.navigation.navigate('ExploreTab')}>
                <GlassCard style={styles.bentoCard}>
                  <View style={styles.bentoIconWrap}>
                    <Ionicons name="compass-outline" size={20} color="#FF6200" />
                  </View>
                  <Text style={styles.bentoTitle} numberOfLines={1}>
                    Explore Deals
                  </Text>
                  <Text style={styles.bentoSub} numberOfLines={2}>
                    Filter by category, distance &amp; discount
                  </Text>
                </GlassCard>
              </ScalePressable>
            </View>

            <View style={styles.bentoCol}>
              <ScalePressable onPress={() => props.navigation.navigate('WalletTab')}>
                <GlassCard peach style={styles.bentoCard}>
                  <View style={styles.bentoIconWrap}>
                    <Ionicons name="qr-code-outline" size={20} color="#FF6200" />
                  </View>
                  <Text style={styles.bentoTitle} numberOfLines={1}>
                    My Wallet
                  </Text>
                  <Text style={styles.bentoSub} numberOfLines={2}>
                    Open claimed QR vouchers in-store
                  </Text>
                </GlassCard>
              </ScalePressable>
            </View>
          </View>
        </ScrollView>
      )}

      {/* Location Picker Modal */}
      <Modal visible={locationModal} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select City</Text>
              <TouchableOpacity onPress={() => setLocationModal(false)}>
                <Ionicons name="close" size={24} color="#6E6259" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.gpsBtn}
              onPress={handleUseCurrentLocation}
              disabled={gps_loading}>
              <Ionicons name="navigate" size={18} color="#FFFFFF" />
              <Text style={styles.gpsBtnText}>
                {gps_loading ? 'Detecting GPS...' : 'Use Current GPS Location'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.orLabel}>OR PICK ANY INDIAN CITY</Text>

            <Dropdown
              style={styles.dropdown}
              placeholderStyle={styles.dropdownPlaceholder}
              selectedTextStyle={styles.dropdownSelected}
              inputSearchStyle={styles.dropdownSearch}
              containerStyle={styles.dropdownContainer}
              itemTextStyle={styles.dropdownItem}
              activeColor="rgba(255, 98, 0, 0.12)"
              search
              searchPlaceholder="Type any Indian city..."
              onChangeText={handleCitySearch}
              data={(cities_array || []).map(c => ({
                label: `${c.name}${c.state && c.state !== 'India' ? `, ${c.state}` : ''}`,
                value: c.name,
                cityObj: c,
              }))}
              labelField="label"
              valueField="value"
              value={selected_location?.city}
              placeholder="Select Indian city..."
              onChange={item => handleSelectCity(item.cityObj)}
            />
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  glowWrap: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
  },
  stickyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 130, 40, 0.16)',
  },
  topLogo: {
    width: 42,
    height: 32,
  },
  greetingWrap: { flex: 1 },
  greeting: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A1512',
    letterSpacing: -0.3,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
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
    gap: 5,
    backgroundColor: '#FFF1E6',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.28)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 18,
  },
  savedPillText: {
    color: '#FF6200',
    fontSize: 12,
    fontWeight: '800',
  },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingTop: 14,
    paddingBottom: 120,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    marginHorizontal: 16,
    marginBottom: 14,
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  searchPlaceholder: {
    flexShrink: 1,
    color: '#6E6259',
    fontSize: 14,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    marginBottom: 14,
    justifyContent: 'space-between',
    rowGap: 10,
  },
  categoryCell: {
    width: '23%',
  },
  categoryTile: {
    height: 76,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  categoryIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 98, 0, 0.10)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroShadowWrap: {
    marginHorizontal: 16,
    borderRadius: 24,
    shadowColor: '#FF6200',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 7,
  },
  heroCardWrap: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
  },
  heroImageWrap: {
    height: 152,
    width: '100%',
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroImageOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  heroTopBadges: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  heroEyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(26, 21, 18, 0.65)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  heroEyebrowText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroDiscountBadge: {
    backgroundColor: '#FF6200',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
  },
  heroDiscountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  heroBody: {
    padding: 18,
    backgroundColor: '#FFFFFF',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A1512',
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  heroMerchant: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF6200',
    marginTop: 5,
  },
  heroDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  heroMetaText: {
    color: '#6E6259',
    fontSize: 12,
    fontWeight: '600',
  },
  heroRemaining: {
    color: '#16A34A',
    fontSize: 12,
    fontWeight: '800',
  },
  heroFooter: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroCtaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FF6200',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  heroCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionBlock: {
    marginTop: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A1512',
    letterSpacing: -0.2,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF6200',
  },
  horizontalList: {
    paddingHorizontal: 16,
  },
  bentoGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 20,
    gap: 12,
  },
  bentoCol: { flex: 1 },
  bentoCard: {
    borderRadius: 24,
    padding: 18,
    minHeight: 132,
  },
  bentoIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 98, 0, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  bentoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1512',
  },
  bentoSub: {
    fontSize: 12,
    color: '#6E6259',
    marginTop: 4,
    lineHeight: 17,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 130, 40, 0.22)',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#1A1512',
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
    borderRadius: 14,
  },
  gpsBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  orLabel: {
    color: '#6E6259',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
    marginVertical: 14,
  },
  dropdown: {
    height: 50,
    borderColor: 'rgba(255, 130, 40, 0.25)',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#FFF9F4',
  },
  dropdownPlaceholder: { color: '#8C7F75', fontSize: 14 },
  dropdownSelected: { color: '#1A1512', fontSize: 14, fontWeight: '600' },
  dropdownSearch: { color: '#1A1512', fontSize: 14, borderRadius: 10 },
  dropdownContainer: {
    backgroundColor: '#FFFFFF',
    borderColor: 'rgba(255, 130, 40, 0.25)',
    borderRadius: 14,
  },
  dropdownItem: { color: '#1A1512', fontSize: 14 },
});
