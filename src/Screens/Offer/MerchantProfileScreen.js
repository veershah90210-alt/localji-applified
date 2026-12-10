import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Modal,
  StatusBar,
  StyleSheet,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useOfferContext } from '../../context/offer_context';
import CustomHeader from '../../Component/CustomHeader';
import CustomButton from '../../Component/CustomButton';
import CustomInput from '../../Component/CustomInput';
import OfferCard from '../../Component/OfferCard';
import ReviewCard from '../../Component/ReviewCard';
import Loader from '../../Component/Loader';
import colors from '../../Utils/colors';
import { getMerchantImageUri } from '../../Utils/media';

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

  const [reviewModal, setReviewModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (merchantId) {
      FetchMerchantDetail(merchantId, props);
    }
  }, [merchantId]);

  const merchant = selected_merchant;

  const handleReviewSubmit = async () => {
    await SubmitReview(
      { merchant_id: merchant.id, rating, comment },
      props,
    );
    setReviewModal(false);
    setComment('');
  };

  return (
    <LinearGradient colors={colors.gradient} style={styles.container}>
      <StatusBar backgroundColor={colors.themecolor} barStyle="light-content" />
      <CustomHeader
        title="Merchant Store"
        subtitle="LOCAL PARTNER"
        onBack={() => props.navigation.goBack()}
      />
      {merchant_detail_loading || !merchant ? (
        <Loader />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <Image
              source={{ uri: getMerchantImageUri(merchant) }}
              style={styles.bannerImg}
              resizeMode="cover"
            />
            <Text style={styles.name}>{merchant.business_name}</Text>
            <Text style={styles.cat}>
              {merchant.category_name || 'Local Business'} • {merchant.city}
            </Text>
            <Text style={styles.desc}>{merchant.description}</Text>

            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={16} color={colors.gold} />
              <Text style={styles.infoText}>{merchant.address}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={16} color={colors.gold} />
              <Text style={styles.infoText}>{merchant.contact_number}</Text>
            </View>

            <View style={styles.followRow}>
              <Text style={styles.followers}>
                {merchant.followers_count || 0} Followers
              </Text>
              <CustomButton
                title={merchant.is_following ? 'Following' : 'Follow'}
                variant={merchant.is_following ? 'outline' : 'primary'}
                onPress={() => ToggleFollowMerchant(merchant.id, props)}
                style={styles.followBtn}
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>Active Deals</Text>
          {(merchant.offers || []).length === 0 ? (
            <Text style={styles.noReviews}>No active campaigns running right now.</Text>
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
            <Text style={styles.sectionTitle}>Customer Reviews</Text>
            <TouchableOpacity onPress={() => setReviewModal(true)}>
              <Text style={styles.writeReview}>+ Write Review</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.reviewsWrap}>
            {(merchant.reviews || []).length === 0 ? (
              <Text style={styles.noReviews}>No reviews yet. Be the first!</Text>
            ) : (
              merchant.reviews.map(rev => <ReviewCard key={rev.id} item={rev} />)
            )}
          </View>
        </ScrollView>
      )}

      <Modal visible={reviewModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rate {merchant?.business_name}</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map(num => (
                <TouchableOpacity key={num} onPress={() => setRating(num)}>
                  <Ionicons
                    name={num <= rating ? 'star' : 'star-outline'}
                    size={30}
                    color={colors.gold}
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
                title="Submit"
                onPress={handleReviewSubmit}
                loading={review_loading}
                style={styles.modalBtn}
              />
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
    backgroundColor: colors.surface,
    margin: 16,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bannerImg: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: colors.themecolor,
  },
  name: { color: colors.white, fontSize: 22, fontWeight: '800' },
  cat: { color: colors.gold, fontSize: 13, fontWeight: '700', marginTop: 4 },
  desc: { color: colors.textSecondary, fontSize: 14, marginTop: 10, lineHeight: 20 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  infoText: { color: colors.textSecondary, fontSize: 13, flex: 1 },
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
  reviewsWrap: { paddingHorizontal: 16, marginTop: 6 },
  noReviews: { color: colors.textMuted, fontSize: 13, marginTop: 8 },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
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
});
