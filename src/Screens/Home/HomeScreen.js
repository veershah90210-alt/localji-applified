import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Modal,
  RefreshControl,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Dropdown } from 'react-native-element-dropdown';
import { useFocusEffect } from '@react-navigation/native';
import Geolocation from '@react-native-community/geolocation';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from '../../context/login_context';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import OfferCard from '../../Component/OfferCard';
import BrandOfferCard from '../../Component/BrandOfferCard';
import MerchantCard from '../../Component/MerchantCard';
import Loader from '../../Component/Loader';
import EmptyState from '../../Component/EmptyState';
import colors from '../../Utils/colors';
import { requestLocationPermission } from '../../Utils/permissions';
import { getCategoryImageUri } from '../../Utils/media';
import { typography, spacing } from '../../Utils/typography';

const HomeScreen = props => {
  const { user_info } = useLoginContext();
  const {
    categories_array,
    cities_array,
    selected_location,
    theme,
    FetchCategories,
    FetchCities,
    SetLocation,
  } = useBasicContext();
  const t = theme || colors;
  const { FetchHomeFeed, home_feed, home_loading } = useOfferContext();

  const [refreshing, setRefreshing] = useState(false);
  const [locationModal, setLocationModal] = useState(false);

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
    const granted = await requestLocationPermission();
    if (!granted) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Location Denied',
        textBody: 'Please select your city manually from the list.',
      });
      return;
    }
    Geolocation.getCurrentPosition(
      pos => {
        SetLocation({
          city: 'Nearby (GPS)',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          mode: 'gps',
        });
        setLocationModal(false);
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Location Updated',
          textBody: 'Showing deals near your current location',
        });
      },
      () => {
        Toast.show({
          type: ALERT_TYPE.WARNING,
          title: 'GPS Unavailable',
          textBody: 'Please select a city manually.',
        });
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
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

  const openBrandOffer = item => {
    props.navigation.navigate('BrandOfferDetailsScreen', { brandOffer: item });
  };

  const openMerchant = item => {
    props.navigation.navigate('MerchantProfileScreen', { merchantId: item.id });
  };

  const renderSectionHeader = (title, onSeeAll) => (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: t.textWhite }]}>{title}</Text>
      {onSeeAll ? (
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={[styles.seeAll, { color: t.gold }]}>See All</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar backgroundColor={t.themecolor} barStyle={t.statusBar} />

      {/* Top Greeting & Location Bar */}
      <View style={styles.topBar}>
        <View style={styles.greetingWrap}>
          <Text style={[styles.greeting, { color: t.textWhite }]}>
            Hello, {user_info?.name?.split(' ')[0] || 'Explorer'}
          </Text>
          <TouchableOpacity
            style={styles.locationPill}
            onPress={() => setLocationModal(true)}>
            <Ionicons name="location" size={14} color={t.gold} />
            <Text style={[styles.locationText, { color: t.gold }]}>{selected_location?.city || 'Bengaluru'}</Text>
            <Ionicons name="chevron-down" size={14} color={t.gold} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.notifBtn, { backgroundColor: t.surface, borderColor: t.border }]}
          onPress={() => props.navigation.navigate('NotificationsScreen')}>
          <Ionicons name="notifications-outline" size={22} color={t.gold} />
        </TouchableOpacity>
      </View>

      {/* Search Bar Shortcut */}
      <TouchableOpacity
        style={[styles.searchBar, { backgroundColor: t.surface, borderColor: t.border }]}
        onPress={() => props.navigation.navigate('ExploreTab')}
        activeOpacity={0.85}>
        <Ionicons name="search" size={18} color={t.gold} />
        <Text style={[styles.searchPlaceholder, { color: t.textMuted }]}>
          Search shops, restaurants, deals or brands...
        </Text>
      </TouchableOpacity>

      {home_loading && !refreshing ? (
        <Loader />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.gold]}
              tintColor={colors.gold}
            />
          }>
          {/* Image-Driven Category Shortcuts */}
          {categories_array?.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}>
              {categories_array.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.categoryTile}
                  onPress={() =>
                    props.navigation.navigate('ExploreTab', { categoryId: cat.id })
                  }>
                  <Image
                    source={{ uri: getCategoryImageUri(cat.name) }}
                    style={styles.categoryImg}
                    resizeMode="cover"
                  />
                  <View style={styles.categoryOverlay}>
                    <Text style={styles.categoryName} numberOfLines={2}>
                      {cat.name}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}

          {/* Editorial Hero Spotlight Deal */}
          {home_feed?.featured?.[0] ? (
            <OfferCard
              item={home_feed.featured[0]}
              hero
              onPress={openOffer}
            />
          ) : null}

          {/* Featured Offers */}
          {home_feed?.featured?.length > 1 ? (
            <>
              {renderSectionHeader('More Featured Offers', () =>
                props.navigation.navigate('ExploreTab'),
              )}
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={home_feed.featured.slice(1)}
                keyExtractor={item => `feat-${item.id}`}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => (
                  <OfferCard item={item} compact onPress={openOffer} />
                )}
              />
            </>
          ) : null}

          {/* Nearby Deals */}
          {renderSectionHeader('Nearby Deals', () =>
            props.navigation.navigate('ExploreTab', { sort: 'distance' }),
          )}
          {home_feed?.nearby?.length > 0 ? (
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={home_feed.nearby}
              keyExtractor={item => `near-${item.id}`}
              contentContainerStyle={styles.horizontalList}
              renderItem={({ item }) => (
                <OfferCard item={item} compact onPress={openOffer} />
              )}
            />
          ) : (
            <EmptyState
              icon="location-outline"
              title="No Nearby Deals Yet"
              subtitle="Try switching cities or check back soon."
            />
          )}

          {/* Trending Offers */}
          {home_feed?.trending?.length > 0 ? (
            <>
              {renderSectionHeader('Trending Offers', () =>
                props.navigation.navigate('ExploreTab', { sort: 'popular' }),
              )}
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={home_feed.trending}
                keyExtractor={item => `trend-${item.id}`}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => (
                  <OfferCard item={item} compact onPress={openOffer} />
                )}
              />
            </>
          ) : null}

          {/* Popular Local Businesses */}
          {home_feed?.popular_merchants?.length > 0 ? (
            <>
              {renderSectionHeader('Popular Local Businesses')}
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={home_feed.popular_merchants}
                keyExtractor={item => `merch-${item.id}`}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => (
                  <MerchantCard item={item} compact onPress={openMerchant} />
                )}
              />
            </>
          ) : null}

          {/* Recommended Coupons */}
          {home_feed?.recommended?.length > 0 ? (
            <>
              {renderSectionHeader('Recommended For You')}
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={home_feed.recommended}
                keyExtractor={item => `rec-${item.id}`}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => (
                  <OfferCard item={item} compact onPress={openOffer} />
                )}
              />
            </>
          ) : null}

          {/* Recently Added Offers */}
          {home_feed?.recent?.length > 0 ? (
            <>
              {renderSectionHeader('Recently Added')}
              {home_feed.recent.slice(0, 5).map(item => (
                <OfferCard key={`recent-${item.id}`} item={item} onPress={openOffer} />
              ))}
            </>
          ) : null}

          {/* External Brand Offers */}
          {home_feed?.brand_offers?.length > 0 ? (
            <>
              {renderSectionHeader('Official Brand Offers')}
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={home_feed.brand_offers}
                keyExtractor={item => `brand-${item.id}`}
                contentContainerStyle={styles.horizontalList}
                renderItem={({ item }) => (
                  <BrandOfferCard item={item} compact onPress={openBrandOffer} />
                )}
              />
            </>
          ) : null}
        </ScrollView>
      )}

      {/* Location Selector Modal */}
      <Modal visible={locationModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: t.textWhite }]}>Select Your City</Text>
              <TouchableOpacity onPress={() => setLocationModal(false)}>
                <Ionicons name="close" size={24} color={t.gold} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.gpsBtn, { backgroundColor: t.gold }]}
              onPress={handleUseCurrentLocation}>
              <Ionicons name="navigate" size={18} color="#FFFFFF" />
              <Text style={[styles.gpsBtnText, { color: '#FFFFFF' }]}>
                Use Current GPS Location
              </Text>
            </TouchableOpacity>

            <Text style={[styles.cityHeading, { color: t.textMuted }]}>
              OR CHOOSE FROM ALL INDIAN CITIES
            </Text>

            <Dropdown
              style={[styles.cityDropdown, { backgroundColor: t.themecolor, borderColor: t.border }]}
              placeholderStyle={{ color: t.textMuted, fontSize: 14 }}
              selectedTextStyle={{ color: t.textWhite, fontSize: 14, fontWeight: '700' }}
              inputSearchStyle={{ color: t.textWhite, backgroundColor: t.themecolor, borderColor: t.border }}
              containerStyle={{ backgroundColor: t.surface, borderColor: t.border }}
              itemTextStyle={{ color: t.textWhite, fontSize: 14 }}
              activeColor={t.goldFaint}
              search
              searchPlaceholder="Search Indian city..."
              data={(cities_array || []).map(c => ({
                label: `${c.name}, ${c.state}`,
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
  },
  greetingWrap: { flex: 1 },
  greeting: {
    ...typography.display,
    fontSize: 24,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchPlaceholder: {
    color: colors.textMuted,
    fontSize: 13,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  categoryRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  categoryTile: {
    width: 96,
    height: 82,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryImg: {
    width: '100%',
    height: '100%',
  },
  categoryOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 26, 26, 0.55)',
    justifyContent: 'flex-end',
    padding: 7,
  },
  categoryName: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.sm + 2,
  },
  sectionTitle: {
    ...typography.title,
  },
  seeAll: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
  },
  horizontalList: {
    paddingHorizontal: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.gold,
    borderRadius: 10,
    paddingVertical: 12,
    marginBottom: 18,
  },
  gpsBtnText: {
    color: colors.themecolor,
    fontWeight: '800',
    fontSize: 14,
  },
  cityHeading: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  cityDropdown: {
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 165, 116, 0.15)',
  },
  cityName: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
});
