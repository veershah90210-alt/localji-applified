import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Linking,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { triggerSelectionHaptic } from '../../Utils/haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useOfferContext } from '../../context/offer_context';
import { useBasicContext } from '../../context/basic_context';
import { useLoginContext } from '../../context/login_context';
import LocaljiIcon from '../../Component/LocaljiIcon';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import CustomInput from '../../Component/CustomInput';
import KeyboardAwareContainer from '../../Component/KeyboardAwareContainer';
import OfferCard from '../../Component/OfferCard';
import ReviewCard from '../../Component/ReviewCard';
import Loader from '../../Component/Loader';
import colors from '../../Utils/colors';
import { ACCEPT_HEADER, BASE_URL } from '../../Utils/baseUrl';
import { getMerchantImages } from '../../Utils/media';

const MerchantProfileScreen = props => {
  const merchantId = props?.route?.params?.merchantId;
  const {
    FetchMerchantDetail,
    selected_merchant,
    merchant_detail_loading,
    ToggleFollowMerchant,
    SubmitReview,
    review_loading,
  } = useOfferContext();
  const { theme, selected_location } = useBasicContext();
  const { user_info } = useLoginContext();
  const insets = useSafeAreaInsets();
  const t = theme || colors;
  const [refreshing, setRefreshing] = useState(false);

  const [reviewModal, setReviewModal] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingReview, setDeletingReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [previewUri, setPreviewUri] = useState(null);

  useEffect(() => {
    if (merchantId) {
      FetchMerchantDetail(
        merchantId,
        {
          lat: selected_location?.latitude,
          lng: selected_location?.longitude,
        },
        props,
      );
    }
  }, [merchantId, selected_location?.latitude, selected_location?.longitude]);

  const merchant = selected_merchant;
  const galleryImages = merchant ? getMerchantImages(merchant) : [];
  const openInGoogleMaps = () => {
    const lat = merchant?.latitude;
    const lng = merchant?.longitude;
    if (lat === null || lat === undefined || lng === null || lng === undefined) {
      return;
    }
    triggerSelectionHaptic();
    const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    Linking.openURL(url).catch(() => {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: 'Unable to Open Maps',
        textBody: 'Could not open Google Maps on this device.',
      });
    });
  };

  const highlightTags = merchant?.highlights
    ? merchant.highlights
        .split('•')
        .map(s => s.trim())
        .filter(Boolean)
    : [];

  const openNewReview = () => {
    setEditingReview(null);
    setRating(5);
    setComment('');
    setReviewModal(true);
  };

  const openEditReview = rev => {
    setEditingReview(rev);
    setRating(Number(rev.rating) || 5);
    setComment(rev.comment || '');
    setReviewModal(true);
  };

  const handleReviewSubmit = async () => {
    if (editingReview) {
      setSavingEdit(true);
      try {
        const token = await AsyncStorage.getItem('token');
        const res = await axios.put(
          `${BASE_URL}reviews/${editingReview.id}`,
          { rating, comment },
          { headers: { Accept: ACCEPT_HEADER, Authorization: `Bearer ${token}` } },
        );
        if (res.data?.success === 1) {
          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: 'Review Updated',
            textBody: 'Your review has been updated.',
          });
          setReviewModal(false);
          setEditingReview(null);
          setComment('');
          await FetchMerchantDetail(
            merchant.id,
            { lat: selected_location?.latitude, lng: selected_location?.longitude },
            props,
          );
        }
      } catch (err) {
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Error',
          textBody: err.response?.data?.message || 'Unable to update review',
        });
      } finally {
        setSavingEdit(false);
      }
      return;
    }

    await SubmitReview(
      { merchant_id: merchant.id, rating, comment },
      props,
    );
    setReviewModal(false);
    setComment('');
    await FetchMerchantDetail(
      merchant.id,
      { lat: selected_location?.latitude, lng: selected_location?.longitude },
      props,
    );
  };

  const handleConfirmDeleteReview = async () => {
    if (!deleteTarget) return;
    setDeletingReview(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await axios.delete(`${BASE_URL}reviews/${deleteTarget.id}`, {
        headers: { Accept: ACCEPT_HEADER, Authorization: `Bearer ${token}` },
      });
      if (res.data?.success === 1) {
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Review Deleted',
          textBody: 'Your review has been removed.',
        });
        setDeleteTarget(null);
        await FetchMerchantDetail(
          merchant.id,
          { lat: selected_location?.latitude, lng: selected_location?.longitude },
          props,
        );
      }
    } catch (err) {
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Unable to delete review',
      });
    } finally {
      setDeletingReview(false);
    }
  };

  return (
    <LinearGradient colors={t.gradient} style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle={t.statusBar} />
      <CustomHeader
        title="Merchant Store"
        onBack={() => props.navigation.goBack()}
      />
      {(merchant_detail_loading && !refreshing) || !merchant ? (
        <Loader />
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await FetchMerchantDetail(
                  merchantId,
                  { lat: selected_location?.latitude, lng: selected_location?.longitude },
                  props,
                );
                setRefreshing(false);
              }}
              colors={[t.gold]}
              tintColor={t.gold}
            />
          }>
          <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}>
            <View style={styles.galleryWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryRow}>
                {galleryImages.map((uri, idx) => (
                  <TouchableOpacity
                    key={`${uri}-${idx}`}
                    activeOpacity={0.9}
                    onPress={() => setPreviewUri(uri)}>
                    <Image
                      source={{ uri }}
                      style={[
                        styles.bannerImg,
                        galleryImages.length === 1 && styles.bannerImgSingle,
                      ]}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {galleryImages.length > 1 ? (
                <View style={[styles.photoCountBadge, { backgroundColor: t.overlay }]}>
                  <Ionicons name="images-outline" size={12} color="#FFFFFF" />
                  <Text style={styles.photoCountText}>{galleryImages.length} photos</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.nameRatingRow}>
              <Text style={[styles.name, { color: t.textWhite, flex: 1 }]} numberOfLines={2}>
                {merchant.business_name}
              </Text>
              <View style={[styles.topRatingPill, { backgroundColor: t.goldFaint, borderColor: t.border }]}>
                <Ionicons name="star" size={13} color={t.gold} />
                <Text style={[styles.topRatingText, { color: t.textWhite }]}>
                  {merchant.rating_summary?.total_reviews > 0
                    ? `${merchant.rating_summary.average_rating} (${merchant.rating_summary.total_reviews})`
                    : 'New'}
                </Text>
              </View>
            </View>
            <Text style={[styles.cat, { color: t.gold }]}>
              {merchant.category_name || 'Local Business'} • {merchant.city}
              {merchant.distance_km !== null && merchant.distance_km !== undefined
                ? ` • ${merchant.distance_km} km away`
                : ''}
              {merchant.price_range ? ` • ${merchant.price_range}` : ''}
            </Text>
            <Text style={[styles.desc, { color: t.textSecondary }]}>{merchant.description}</Text>

            {highlightTags.length > 0 ? (
              <View style={styles.highlightsWrap}>
                {highlightTags.map((tag, idx) => (
                  <View
                    key={`${tag}-${idx}`}
                    style={[styles.highlightChip, { backgroundColor: t.goldFaint, borderColor: t.border }]}>
                    <Ionicons name="sparkles-outline" size={12} color={t.gold} />
                    <Text style={[styles.highlightText, { color: t.textWhite }]}>{tag}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={[styles.followRow, { borderTopColor: t.border }]}>
              <View>
                <Text style={[styles.followersCount, { color: t.textWhite }]}>
                  {merchant.followers_count || 0}
                </Text>
                <Text style={[styles.followersLabel, { color: t.textMuted }]}>Followers</Text>
              </View>
              <CustomButton
                title={merchant.is_following ? 'Following' : 'Follow Store'}
                icon={merchant.is_following ? 'checkmark' : 'add'}
                variant={merchant.is_following ? 'outline' : 'primary'}
                onPress={() => ToggleFollowMerchant(merchant.id, props)}
                style={styles.followBtn}
              />
            </View>
          </View>

          <View style={[styles.detailsCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.detailsHeading, { color: t.gold }]}>STORE DETAILS &amp; HOURS</Text>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.detailItem}
              onPress={openInGoogleMaps}
              disabled={!merchant.latitude || !merchant.longitude}>
              <View style={[styles.detailIconCircle, { backgroundColor: t.surfaceLight }]}>
                <LocaljiIcon name="location" size={16} inkColor={t.textSecondary} accentColor={t.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.infoText, { color: t.textSecondary }]}>
                  {merchant.address}
                </Text>
                {merchant.latitude && merchant.longitude ? (
                  <View style={styles.mapsLinkRow}>
                    <LocaljiIcon name="directions" size={13} inkColor={t.textWhite} accentColor={t.textWhite} />
                    <Text style={[styles.mapsLinkText, { color: t.textWhite }]}>
                      Open in Google Maps
                    </Text>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
            {merchant.contact_number ? (
              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.detailItem}
                onPress={async () => {
                  const cleaned = String(merchant.contact_number || '').replace(/[^\d+]/g, '');
                  if (!cleaned) return;
                  try {
                    await Linking.openURL(`tel:${cleaned}`);
                  } catch (_err) {
                    Toast.show({
                      type: ALERT_TYPE.DANGER,
                      title: 'Cannot Place Call',
                      textBody: 'Unable to open the phone dialer on this device.',
                    });
                  }
                }}>
                <View style={[styles.detailIconCircle, { backgroundColor: t.surfaceLight }]}>
                  <LocaljiIcon name="call" size={16} inkColor={t.textSecondary} accentColor={t.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.infoText, { color: t.textSecondary }]}>
                    {merchant.contact_number}
                  </Text>
                  <View style={styles.mapsLinkRow}>
                    <LocaljiIcon name="call" size={12} inkColor={t.textWhite} accentColor={t.textWhite} />
                    <Text style={[styles.mapsLinkText, { color: t.textWhite }]}>
                      Call Store
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : null}
            {merchant.opening_hours ? (
              <View style={styles.detailItem}>
                <View style={[styles.detailIconCircle, { backgroundColor: t.goldFaint }]}>
                  <Ionicons name="time-outline" size={16} color={t.gold} />
                </View>
                <Text style={[styles.infoText, { color: t.textSecondary }]}>{merchant.opening_hours}</Text>
              </View>
            ) : null}
            {merchant.website ? (
              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.detailItem}
                onPress={async () => {
                  const raw = String(merchant.website || '').trim();
                  if (!raw) return;
                  triggerSelectionHaptic();
                  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                  try {
                    await Linking.openURL(url);
                  } catch (_err) {
                    Toast.show({
                      type: ALERT_TYPE.WARNING,
                      title: 'Unable to Open Website',
                      textBody: 'Could not open this website link on your device.',
                    });
                  }
                }}>
                <View style={[styles.detailIconCircle, { backgroundColor: t.goldFaint }]}>
                  <Ionicons name="globe-outline" size={16} color={t.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.infoText, { color: t.gold }]} numberOfLines={1}>
                    {merchant.website}
                  </Text>
                  <View style={styles.mapsLinkRow}>
                    <Ionicons name="open-outline" size={12} color={t.textWhite} />
                    <Text style={[styles.mapsLinkText, { color: t.textWhite }]}>
                      Visit Website
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={[styles.sectionTitle, { color: t.gold }]}>Active Deals</Text>
          {(merchant.offers || []).length === 0 ? (
            <View
              style={[
                styles.emptyDealsCard,
                { backgroundColor: t.surface, borderColor: t.border },
              ]}>
              <View style={[styles.emptyDealsIcon, { backgroundColor: t.goldFaint }]}>
                <LocaljiIcon name="offers" size={22} accentColor={t.gold} />
              </View>
              <Text style={[styles.emptyDealsTitle, { color: t.textWhite }]}>
                No Active Deals Right Now
              </Text>
              <Text style={[styles.emptyDealsSub, { color: t.textMuted }]}>
                {merchant.is_following
                  ? 'You are following this store — we will notify you when new deals go live.'
                  : 'Follow this store to get notified as soon as new deals are posted.'}
              </Text>
            </View>
          ) : (
            merchant.offers.map(offer => (
              <OfferCard
                key={offer.id}
                item={{ ...offer, business_name: merchant.business_name }}
                onPress={() =>
                  props.navigation.navigate('OfferDetailsScreen', {
                    offerId: offer.id,
                    offer,
                  })
                }
              />
            ))
          )}

          <View style={styles.reviewsHeader}>
            <Text style={[styles.sectionTitle, { color: t.gold }]}>Customer Reviews</Text>
            <TouchableOpacity
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={openNewReview}>
              <Text style={[styles.writeReview, { color: t.gold }]}>+ Write Review</Text>
            </TouchableOpacity>
          </View>

          {merchant.rating_summary && merchant.rating_summary.total_reviews > 0 ? (
            <View style={[styles.ratingSummaryCard, { backgroundColor: t.surface, borderColor: t.border }]}>
              <View style={styles.ratingLeft}>
                <Text style={[styles.avgRatingVal, { color: t.textWhite }]}>
                  {merchant.rating_summary.average_rating}
                </Text>
                <View style={styles.avgStarsRow}>
                  {[1, 2, 3, 4, 5].map(num => (
                    <Ionicons
                      key={num}
                      name={num <= Math.round(merchant.rating_summary.average_rating) ? 'star' : 'star-outline'}
                      size={13}
                      color={t.gold}
                    />
                  ))}
                </View>
                <Text style={[styles.totalRevText, { color: t.textMuted }]}>
                  {merchant.rating_summary.total_reviews}{' '}
                  {merchant.rating_summary.total_reviews === 1 ? 'review' : 'reviews'}
                </Text>
              </View>
              <View style={styles.ratingBars}>
                {[5, 4, 3, 2, 1].map(star => {
                  const count = merchant.rating_summary.breakdown?.[star] || 0;
                  const pct =
                    merchant.rating_summary.total_reviews > 0
                      ? (count / merchant.rating_summary.total_reviews) * 100
                      : 0;
                  return (
                    <View key={star} style={styles.barRow}>
                      <Text style={[styles.barLabel, { color: t.textMuted }]}>{star}★</Text>
                      <View style={[styles.barTrack, { backgroundColor: t.surfaceLight }]}>
                        <View
                          style={[
                            styles.barFill,
                            { backgroundColor: t.gold, width: `${pct}%` },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barCount, { color: t.textMuted }]}>{count}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={styles.reviewsWrap}>
            {(merchant.reviews || []).length === 0 ? (
              <View
                style={[
                  styles.emptyReviewsCard,
                  { backgroundColor: t.surface, borderColor: t.border },
                ]}>
                <Ionicons name="chatbubble-ellipses-outline" size={20} color={t.textMuted} />
                <Text style={[styles.noReviews, { color: t.textMuted, marginTop: 4 }]}>
                  No reviews yet. Be the first to share your experience!
                </Text>
              </View>
            ) : (
              merchant.reviews.map(rev => (
                <ReviewCard
                  key={rev.id}
                  item={rev}
                  currentUserId={user_info?.id}
                  onEdit={openEditReview}
                  onDelete={setDeleteTarget}
                />
              ))
            )}
          </View>
        </ScrollView>
      )}

      <Modal visible={Boolean(previewUri)} transparent animationType="fade">
        <View style={[styles.previewOverlay, { backgroundColor: t.overlay }]}>
          <TouchableOpacity
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.previewClose}
            onPress={() => setPreviewUri(null)}>
            <Ionicons name="close-circle" size={34} color="#FFFFFF" />
          </TouchableOpacity>
          {previewUri ? (
            <Image
              source={{ uri: previewUri }}
              style={styles.previewImg}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>

      <Modal visible={reviewModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <KeyboardAwareContainer
            inModal
            contentContainerStyle={styles.modalScrollCenter}>
            <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
            <Text style={[styles.modalTitle, { color: t.textWhite }]}>
              {editingReview ? 'Edit Your Review' : `Rate ${merchant?.business_name}`}
            </Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map(num => (
                <TouchableOpacity key={num} onPress={() => setRating(num)}>
                  <Ionicons
                    name={num <= rating ? 'star' : 'star-outline'}
                    size={30}
                    color={t.gold}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <CustomInput
              label="Your Review"
              value={comment}
              onChangeText={setComment}
              placeholder="Share your experience..."
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setReviewModal(false)}
                style={styles.modalBtn}
              />
              <CustomButton
                title={editingReview ? 'Save' : 'Submit'}
                onPress={handleReviewSubmit}
                loading={review_loading || savingEdit}
                style={styles.modalBtn}
              />
            </View>
            </View>
          </KeyboardAwareContainer>
        </View>
      </Modal>

      {/* Delete Review Confirmation Modal */}
      <Modal visible={Boolean(deleteTarget)} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: t.overlay }]}>
          <View style={styles.modalScrollCenter}>
            <View style={[styles.modalCard, { backgroundColor: t.surface, borderColor: t.border }]}>
              <Text style={[styles.modalTitle, { color: t.danger }]}>Delete Review?</Text>
              <Text style={[styles.deleteSub, { color: t.textSecondary }]}>
                Are you sure you want to permanently remove your review?
              </Text>
              <View style={styles.modalActions}>
                <CustomButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setDeleteTarget(null)}
                  style={styles.modalBtn}
                />
                <CustomButton
                  title="Delete"
                  variant="danger"
                  onPress={handleConfirmDeleteReview}
                  loading={deletingReview}
                  style={styles.modalBtn}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
};

export default MerchantProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: 40 },
  card: {
    margin: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  detailsCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  detailsHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  followersCount: { fontSize: 18, fontWeight: '900' },
  followersLabel: { fontSize: 11, fontWeight: '600' },
  galleryWrap: { position: 'relative', marginBottom: 12 },
  galleryRow: { gap: 10 },
  bannerImg: {
    width: 260,
    height: 165,
    borderRadius: 10,
    backgroundColor: colors.themecolor,
  },
  bannerImgSingle: {
    width: 320,
  },
  photoCountBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  photoCountText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  highlightsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  highlightText: { fontSize: 11, fontWeight: '600' },
  previewOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  previewClose: { position: 'absolute', top: 44, right: 20, zIndex: 10 },
  previewImg: { width: '100%', height: '75%' },
  nameRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  topRatingText: { fontSize: 12, fontWeight: '800' },
  name: { color: colors.white, fontSize: 22, fontWeight: '800' },
  cat: { color: colors.gold, fontSize: 13, fontWeight: '700', marginTop: 4 },
  desc: { color: colors.textSecondary, fontSize: 14, marginTop: 10, lineHeight: 20 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  infoText: { color: colors.textSecondary, fontSize: 13, flex: 1 },
  mapsLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },
  mapsLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  followRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 165, 116, 0.2)',
  },
  followers: { color: colors.white, fontSize: 14, fontWeight: '700' },
  followBtn: { paddingVertical: 8, paddingHorizontal: 20 },
  sectionTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '800',
    marginHorizontal: 16,
    marginTop: 12,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  writeReview: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
    marginRight: 16,
  },
  reviewsWrap: { paddingHorizontal: 16, marginTop: 8 },
  noReviews: { color: colors.textMuted, fontSize: 13, marginTop: 8, textAlign: 'center' },
  emptyDealsCard: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  emptyDealsIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  emptyDealsTitle: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDealsSub: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 4,
  },
  emptyReviewsCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  modalScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.white, fontSize: 18, fontWeight: '800', marginBottom: 12 },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 16 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
  ratingSummaryCard: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    gap: 16,
    alignItems: 'center',
  },
  ratingLeft: { alignItems: 'center', minWidth: 76 },
  avgRatingVal: { fontSize: 28, fontWeight: '900' },
  avgStarsRow: { flexDirection: 'row', gap: 2, marginTop: 2 },
  totalRevText: { fontSize: 11, marginTop: 4, fontWeight: '600' },
  ratingBars: { flex: 1, gap: 4 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barLabel: { fontSize: 11, fontWeight: '700', width: 22 },
  barTrack: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  barCount: { fontSize: 11, width: 18, textAlign: 'right' },
  deleteSub: { fontSize: 14, marginBottom: 16, lineHeight: 20 },
});
