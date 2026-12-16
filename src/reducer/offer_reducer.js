import {
  GET_HOME_FEED_BEGIN,
  GET_HOME_FEED_SUCCESS,
  GET_HOME_FEED_ERROR,
  SEARCH_OFFERS_BEGIN,
  SEARCH_OFFERS_SUCCESS,
  SEARCH_OFFERS_ERROR,
  GET_OFFER_DETAIL_BEGIN,
  GET_OFFER_DETAIL_SUCCESS,
  GET_OFFER_DETAIL_ERROR,
  GET_MERCHANT_DETAIL_BEGIN,
  GET_MERCHANT_DETAIL_SUCCESS,
  GET_MERCHANT_DETAIL_ERROR,
  TOGGLE_FAVORITE_SUCCESS,
  TOGGLE_FOLLOW_SUCCESS,
  ADD_REVIEW_BEGIN,
  ADD_REVIEW_SUCCESS,
  ADD_REVIEW_ERROR,
  REPORT_OFFER_BEGIN,
  REPORT_OFFER_SUCCESS,
  REPORT_OFFER_ERROR,
  GET_BRAND_OFFERS_BEGIN,
  GET_BRAND_OFFERS_SUCCESS,
  GET_BRAND_OFFERS_ERROR,
} from '../Utils/actions';

const offer_reducer = (state, action) => {
  switch (action.type) {
    case GET_HOME_FEED_BEGIN:
      return { ...state, home_loading: true };
    case GET_HOME_FEED_SUCCESS:
      return {
        ...state,
        home_loading: false,
        home_loaded: true,
        home_feed: action.payload || {
          featured: [],
          nearby: [],
          trending: [],
          popular_merchants: [],
          recommended: [],
          recent: [],
          brand_offers: [],
        },
      };
    case GET_HOME_FEED_ERROR:
      return { ...state, home_loading: false, home_loaded: true };

    case SEARCH_OFFERS_BEGIN:
      return { ...state, search_loading: true };
    case SEARCH_OFFERS_SUCCESS:
      return {
        ...state,
        search_loading: false,
        search_loaded: true,
        search_results: action.payload || [],
      };
    case SEARCH_OFFERS_ERROR:
      return {
        ...state,
        search_loading: false,
        search_loaded: true,
        search_results: [],
      };

    case GET_OFFER_DETAIL_BEGIN:
      return { ...state, detail_loading: true };
    case GET_OFFER_DETAIL_SUCCESS:
      return { ...state, detail_loading: false, selected_offer: action.payload || null };
    case GET_OFFER_DETAIL_ERROR:
      return { ...state, detail_loading: false, selected_offer: null };

    case GET_MERCHANT_DETAIL_BEGIN:
      return { ...state, merchant_detail_loading: true };
    case GET_MERCHANT_DETAIL_SUCCESS:
      return {
        ...state,
        merchant_detail_loading: false,
        selected_merchant: action.payload || null,
      };
    case GET_MERCHANT_DETAIL_ERROR:
      return { ...state, merchant_detail_loading: false, selected_merchant: null };

    case TOGGLE_FAVORITE_SUCCESS:
      return {
        ...state,
        selected_offer:
          state.selected_offer && state.selected_offer.id === action.payload.offer_id
            ? { ...state.selected_offer, is_favorite: action.payload.is_favorite }
            : state.selected_offer,
      };

    case TOGGLE_FOLLOW_SUCCESS:
      return {
        ...state,
        selected_merchant:
          state.selected_merchant &&
          state.selected_merchant.id === action.payload.merchant_id
            ? {
                ...state.selected_merchant,
                is_following: action.payload.is_following,
                followers_count: action.payload.followers_count,
              }
            : state.selected_merchant,
      };

    case ADD_REVIEW_BEGIN:
      return { ...state, review_loading: true };
    case ADD_REVIEW_SUCCESS:
      return {
        ...state,
        review_loading: false,
        selected_merchant: state.selected_merchant
          ? {
              ...state.selected_merchant,
              reviews: [action.payload, ...(state.selected_merchant.reviews || [])],
            }
          : state.selected_merchant,
      };
    case ADD_REVIEW_ERROR:
      return { ...state, review_loading: false };

    case REPORT_OFFER_BEGIN:
      return { ...state, report_loading: true };
    case REPORT_OFFER_SUCCESS:
    case REPORT_OFFER_ERROR:
      return { ...state, report_loading: false };

    case GET_BRAND_OFFERS_BEGIN:
      return { ...state, brand_offers_loading: true };
    case GET_BRAND_OFFERS_SUCCESS:
      return {
        ...state,
        brand_offers_loading: false,
        brand_offers_loaded: true,
        brand_offers_array: action.payload || [],
      };
    case GET_BRAND_OFFERS_ERROR:
      return {
        ...state,
        brand_offers_loading: false,
        brand_offers_loaded: true,
        brand_offers_array: [],
      };

    case 'GET_MERCHANTS_LIST_BEGIN':
      return { ...state, merchants_list_loading: true };
    case 'GET_MERCHANTS_LIST_SUCCESS':
      return {
        ...state,
        merchants_list_loading: false,
        merchants_loaded: true,
        merchants_list_array: action.payload || [],
      };
    case 'GET_MERCHANTS_LIST_ERROR':
      return {
        ...state,
        merchants_list_loading: false,
        merchants_loaded: true,
        merchants_list_array: [],
      };

    default:
      return { ...state };
  }
};

export default offer_reducer;
