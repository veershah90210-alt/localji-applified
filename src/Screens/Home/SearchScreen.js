import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useBasicContext } from '../../context/basic_context';
import { useOfferContext } from '../../context/offer_context';
import OfferCard from '../../Component/OfferCard';
import ScalePressable from '../../Component/ScalePressable';
import LocaljiIcon from '../../Component/LocaljiIcon';
import EmptyState from '../../Component/EmptyState';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import { getMerchantImageUri } from '../../Utils/media';
import { scoreSearchMatch } from '../../Utils/search';
import { ACCEPT_HEADER, unified_search_url } from '../../Utils/baseUrl';
import colors from '../../Utils/colors';
import { fonts } from '../../Utils/typography';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'offer', label: 'Deals' },
  { key: 'merchant', label: 'Stores' },
  { key: 'brand', label: 'Brands' },
];

const SearchScreen = props => {
  const initialQuery = props?.route?.params?.initialQuery || '';
  const { selected_location, theme } = useBasicContext();
  const { home_feed } = useOfferContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;

  const [query, setQuery] = useState(initialQuery);
  const [filterKind, setFilterKind] = useState('all');
  const [remoteResults, setRemoteResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setRemoteResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const cityParam =
          selected_location?.city && selected_location.city !== 'Nearby (GPS)'
            ? selected_location.city
            : undefined;
        const res = await axios.get(unified_search_url, {
          params: {
            q: trimmed,
            city: cityParam,
            lat: selected_location?.latitude,
            lng: selected_location?.longitude,
          },
          headers: { Accept: ACCEPT_HEADER },
        });
        if (!cancelled && res.data?.success === 1 && Array.isArray(res.data.data)) {
          setRemoteResults(res.data.data);
        }
      } catch (_err) {
        // Fallback to local feed scoring below if offline
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, selected_location?.city, selected_location?.latitude, selected_location?.longitude]);

  const combinedResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const byKey = new Map();
    for (const r of remoteResults) {
      if (r?.key) byKey.set(r.key, r);
    }

    // Merge local home_feed matches if remote didn't return them yet
    const offerPools = [
      ...(home_feed?.featured || []),
      ...(home_feed?.nearby || []),
      ...(home_feed?.trending || []),
      ...(home_feed?.recommended || []),
      ...(home_feed?.recent || []),
    ];
    for (const o of offerPools) {
      if (!o?.id) continue;
      const key = `offer-${o.id}`;
      if (byKey.has(key)) continue;
      const discountStr =
        o.discount_type === 'percentage'
          ? `${o.discount_value}% off`
          : `${o.discount_value || ''} off`;
      const score = scoreSearchMatch(
        trimmed,
        [o.title, o.business_name],
        [o.category_name, o.highlights, discountStr],
        [o.description, o.terms, o.address, o.city],
      );
      if (score > 0) {
        byKey.set(key, { kind: 'offer', key, match_score: score, ...o });
      }
    }

    for (const m of home_feed?.popular_merchants || []) {
      if (!m?.id) continue;
      const key = `merchant-${m.id}`;
      if (byKey.has(key)) continue;
      const score = scoreSearchMatch(
        trimmed,
        [m.business_name],
        [m.category_name, m.highlights],
        [m.description, m.address, m.landmark, m.city],
      );
      if (score > 0) {
        byKey.set(key, { kind: 'merchant', key, match_score: score, ...m });
      }
    }

    for (const b of home_feed?.brand_offers || []) {
      if (!b?.id) continue;
      const key = `brand-${b.id}`;
      if (byKey.has(key)) continue;
      const score = scoreSearchMatch(
        trimmed,
        [b.brand_name, b.title],
        [b.coupon_code],
        [b.description, b.terms],
      );
      if (score > 0) {
        byKey.set(key, { kind: 'brand', key, match_score: score, ...b });
      }
    }

    const list = Array.from(byKey.values()).filter(
      item => filterKind === 'all' || item.kind === filterKind,
    );

    list.sort((a, b) => {
      if ((b.match_score || 0) !== (a.match_score || 0)) {
        return (b.match_score || 0) - (a.match_score || 0);
      }
      const distA = a.distance_km ?? 9999;
      const distB = b.distance_km ?? 9999;
      if (distA !== distB) return distA - distB;
      return (b.id || 0) - (a.id || 0);
    });

    return list;
  }, [query, remoteResults, home_feed, filterKind]);

  const renderResultItem = ({ item }) => {
    if (item.kind === 'offer') {
      return (
        <OfferCard
          item={item}
          onPress={offer => {
            Keyboard.dismiss();
            props.navigation.navigate('OfferDetailsScreen', {
              offerId: offer.id,
              offer,
            });
          }}
        />
      );
    }

    if (item.kind === 'merchant') {
      const count = item?.active_campaigns_count || 0;
      return (
        <ScalePressable
          scaleTo={0.98}
          style={[
            styles.storeCard,
            { backgroundColor: t.surface, borderColor: t.border },
          ]}
          onPress={() => {
            Keyboard.dismiss();
            props.navigation.navigate('MerchantProfileScreen', { merchantId: item.id });
          }}>
          <Image
            source={{ uri: getMerchantImageUri(item) }}
            style={[styles.storeImg, { backgroundColor: t.surfaceLight }]}
            resizeMode="cover"
          />
          <View style={styles.storeInfo}>
            <View style={styles.badgeRow}>
              <View style={[styles.typeBadge, { backgroundColor: t.goldFaint }]}>
                <Text style={[styles.typeBadgeText, { color: t.gold }]}>STORE</Text>
              </View>
              {item?.category_name ? (
                <Text style={[styles.catLabel, { color: t.textMuted }]} numberOfLines={1}>
                  {item.category_name}
                </Text>
              ) : null}
            </View>
            <Text style={[styles.itemTitle, { color: t.textWhite }]} numberOfLines={1}>
              {item.business_name}
            </Text>
            <Text style={[styles.itemSub, { color: t.textSecondary }]} numberOfLines={1}>
              {item.address || item.city || 'Local Store'}
            </Text>
            <View style={styles.metaRow}>
              {item.distance_km !== null && item.distance_km !== undefined ? (
                <Text style={[styles.metaText, { color: t.textMuted }]}>
                  {item.distance_km} km
                </Text>
              ) : null}
              <Text style={[styles.metaText, { color: t.gold, fontWeight: '700' }]}>
                {count} active {count === 1 ? 'deal' : 'deals'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={16} color={t.textMuted} />
        </ScalePressable>
      );
    }

    // Brand offer
    return (
      <ScalePressable
        scaleTo={0.98}
        style={[
          styles.storeCard,
          { backgroundColor: t.surface, borderColor: t.border },
        ]}
        onPress={() => {
          Keyboard.dismiss();
          props.navigation.navigate('BrandOfferDetailsScreen', { brandOffer: item });
        }}>
        <View style={[styles.brandThumb, { backgroundColor: t.goldFaint }]}>
          <LocaljiIcon name="deals" size={28} />
        </View>
        <View style={styles.storeInfo}>
          <View style={styles.badgeRow}>
            <View style={[styles.typeBadge, { backgroundColor: t.goldFaint }]}>
              <Text style={[styles.typeBadgeText, { color: t.gold }]}>BRAND</Text>
            </View>
            <Text style={[styles.catLabel, { color: t.textMuted }]} numberOfLines={1}>
              {item.brand_name}
            </Text>
          </View>
          <Text style={[styles.itemTitle, { color: t.textWhite }]} numberOfLines={2}>
            {item.title}
          </Text>
          {item.coupon_code ? (
            <Text style={[styles.metaText, { color: t.gold, fontWeight: '800', marginTop: 4 }]}>
              Code: {item.coupon_code}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={16} color={t.textMuted} />
      </ScalePressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />

      {/* Top Search Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            backgroundColor: t.surface,
            borderBottomColor: t.border,
          },
        ]}>
        <View style={styles.searchRow}>
          <TouchableOpacity
            onPress={() => props.navigation.goBack()}
            style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={t.textWhite} />
          </TouchableOpacity>
          <View
            style={[
              styles.searchInputWrap,
              { backgroundColor: t.background, borderColor: t.border },
            ]}>
            <LocaljiIcon name="search" size={17} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search products, tags, deals, or stores..."
              placeholderTextColor={t.textMuted}
              style={[styles.searchInput, { color: t.textWhite }]}
              autoFocus={!initialQuery}
              returnKeyType="search"
              autoCorrect={false}
            />
            {loading ? (
              <ActivityIndicator size="small" color={t.gold} />
            ) : query.length > 0 ? (
              <TouchableOpacity
                onPress={() => {
                  triggerSelectionHaptic();
                  setQuery('');
                }}>
                <Ionicons name="close-circle" size={18} color={t.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map(f => {
            const active = filterKind === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                activeOpacity={0.8}
                onPress={() => {
                  triggerSelectionHaptic();
                  setFilterKind(f.key);
                }}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? t.gold : t.background,
                    borderColor: active ? t.gold : t.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : t.textSecondary },
                  ]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
          {query.trim() ? (
            <Text style={[styles.countText, { color: t.textMuted }]}>
              {combinedResults.length} {combinedResults.length === 1 ? 'match' : 'matches'}
            </Text>
          ) : null}
        </View>
      </View>

      <FlatList
        data={combinedResults}
        keyExtractor={item => item.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 32 + insets.bottom },
        ]}
        ListEmptyComponent={
          query.trim() ? (
            <EmptyState
              icon="search-outline"
              title={loading ? 'Searching...' : 'No Matches Found'}
              subtitle={
                loading
                  ? `Looking up "${query.trim()}" across deals and stores...`
                  : `No deals or stores matched "${query.trim()}". Try another keyword or tag.`
              }
            />
          ) : (
            <EmptyState
              icon="sparkles-outline"
              title="Search Anything Nearby"
              subtitle="Type a product, dish, service, tag, or store name to see best-matching results."
            />
          )
        }
        renderItem={renderResultItem}
      />
    </View>
  );
};

export default SearchScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    padding: 4,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  countText: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '700',
  },
  listContent: {
    paddingTop: 6,
    flexGrow: 1,
  },
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    gap: 12,
  },
  storeImg: {
    width: 88,
    height: 88,
    borderRadius: 10,
  },
  brandThumb: {
    width: 88,
    height: 88,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storeInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  itemTitle: {
    fontFamily: fonts.heading,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 3,
  },
  itemSub: {
    fontSize: 12,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },
  metaText: {
    fontSize: 11,
  },
});
