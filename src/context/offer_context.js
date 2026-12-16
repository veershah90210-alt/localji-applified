import React, { useContext, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import offer_reducer from '../reducer/offer_reducer';
import { triggerLightImpact } from '../Utils/haptics';
import { getCached, setCached } from '../Utils/cache';
import { useLoginContext } from './login_context';
import {
  ACCEPT_HEADER,
  get_home_feed_url,
  search_offers_url,
  get_offer_detail_url,
  get_merchant_detail_url,
  toggle_favorite_url,
  toggle_follow_url,
  add_review_url,
  report_offer_url,
  get_brand_offers_url,
} from '../Utils/baseUrl';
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

const OfferContext = React.createContext();

const initialState = {
  home_loading: false,
  home_loaded: false,
  home_feed: {
    featured: [],
    nearby: [],
    trending: [],
    popular_merchants: [],
    recommended: [],
    recent: [],
    brand_offers: [],
  },
  search_loading: false,
  search_loaded: false,
  search_results: [],
  detail_loading: false,
  selected_offer: null,
  merchant_detail_loading: false,
  selected_merchant: null,
  review_loading: false,
  report_loading: false,
  brand_offers_loading: false,
  brand_offers_loaded: false,
  brand_offers_array: [],
  merchants_list_loading: false,
  merchants_loaded: false,
  merchants_list_array: [],
};

export const Offerprovider = ({ children }) => {
  const [state, dispatch] = useReducer(offer_reducer, initialState);
  const { setLogout } = useLoginContext();

  // Pre-warm categories/home_feed from AsyncStorage on app boot for instant HomeScreen render
  React.useEffect(() => {
    getCached('home_v2:latest', 5 * 60 * 1000)
      .then(cached => {
        if (cached?.data) {
          dispatch({ type: GET_HOME_FEED_SUCCESS, payload: cached.data });
        }
      })
      .catch(() => {});
  }, []);

  const authHeaders = async () => {
    const Token = await AsyncStorage.getItem('token');
    return {
      Accept: ACCEPT_HEADER,
      ...(Token ? { Authorization: 'Bearer ' + Token } : {}),
    };
  };

  const FetchHomeFeed = async (locationParams = {}, props, force = false) => {
    const cacheKey = `home_v2:${locationParams?.city || 'gps'}:${Math.round((locationParams?.lat || 0) * 100)}:${Math.round((locationParams?.lng || 0) * 100)}`;
    const cached = !force ? await getCached(cacheKey, 90 * 1000) : null;
    if (cached) {
      dispatch({ type: GET_HOME_FEED_SUCCESS, payload: cached.data });
      if (cached.isFresh) return;
    } else if (!state.home_feed) {
      dispatch({ type: GET_HOME_FEED_BEGIN });
    }
    try {
      const headers = await authHeaders();
      const res = await axios.get(get_home_feed_url, {
        headers,
        params: locationParams,
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        await setCached(cacheKey, res.data.data);
        await setCached('home_v2:latest', res.data.data);
        dispatch({ type: GET_HOME_FEED_SUCCESS, payload: res.data.data });
      } else if (!cached) {
        dispatch({ type: GET_HOME_FEED_ERROR });
      }
    } catch (err) {
      console.log('home_feed error:', err);
      if (!cached) {
        dispatch({ type: GET_HOME_FEED_ERROR });
      }
    }
  };

  const SearchOffers = async (params = {}, props, force = false) => {
    const cacheKey = `search_v2:${JSON.stringify(params)}`;
    const cached = !force ? await getCached(cacheKey, 60 * 1000) : null;
    if (cached) {
      dispatch({ type: SEARCH_OFFERS_SUCCESS, payload: cached.data });
      if (cached.isFresh) return;
    } else {
      dispatch({ type: SEARCH_OFFERS_BEGIN });
    }
    try {
      const headers = await authHeaders();
      const res = await axios.get(search_offers_url, { headers, params });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        await setCached(cacheKey, res.data.data);
        dispatch({ type: SEARCH_OFFERS_SUCCESS, payload: res.data.data });
      } else if (!cached) {
        dispatch({ type: SEARCH_OFFERS_ERROR });
      }
    } catch (err) {
      console.log('search_offers error:', err);
      if (!cached) {
        dispatch({ type: SEARCH_OFFERS_ERROR });
      }
    }
  };

  const FetchOfferDetail = async (offerId, params = {}, props) => {
    dispatch({ type: GET_OFFER_DETAIL_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(`${get_offer_detail_url}${offerId}`, {
        headers,
        params,
      });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_OFFER_DETAIL_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_OFFER_DETAIL_ERROR });
      }
    } catch (err) {
      console.log('offer_detail error:', err);
      dispatch({ type: GET_OFFER_DETAIL_ERROR });
    }
  };

  const FetchMerchantDetail = async (merchantId, paramsOrProps = {}, maybeProps) => {
    const isProps = paramsOrProps && paramsOrProps.navigation !== undefined;
    const params = isProps ? {} : paramsOrProps || {};
    const props = isProps ? paramsOrProps : maybeProps;
    dispatch({ type: GET_MERCHANT_DETAIL_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(`${get_merchant_detail_url}${merchantId}`, {
        headers,
        params,
      });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_MERCHANT_DETAIL_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_MERCHANT_DETAIL_ERROR });
      }
    } catch (err) {
      console.log('merchant_detail error:', err);
      dispatch({ type: GET_MERCHANT_DETAIL_ERROR });
    }
  };

  const ToggleFavorite = async (offerId, props) => {
    const prevFav = Boolean(state.selected_offer?.is_favorite);
    triggerLightImpact();
    dispatch({
      type: TOGGLE_FAVORITE_SUCCESS,
      payload: { offer_id: offerId, is_favorite: !prevFav },
    });
    try {
      const headers = await authHeaders();
      const res = await axios.post(
        toggle_favorite_url,
        { offer_id: offerId },
        { headers },
      );
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({
          type: TOGGLE_FAVORITE_SUCCESS,
          payload: { offer_id: offerId, is_favorite: res.data.data.is_favorite },
        });
      } else {
        dispatch({
          type: TOGGLE_FAVORITE_SUCCESS,
          payload: { offer_id: offerId, is_favorite: prevFav },
        });
      }
    } catch (err) {
      console.log('toggle_favorite error:', err);
      dispatch({
        type: TOGGLE_FAVORITE_SUCCESS,
        payload: { offer_id: offerId, is_favorite: prevFav },
      });
    }
  };

  const ToggleFollowMerchant = async (merchantId, props) => {
    const prevFollowing = Boolean(state.selected_merchant?.is_following);
    const prevCount = Number(state.selected_merchant?.followers_count || 0);
    const nextFollowing = !prevFollowing;
    const optimisticCount = Math.max(0, prevCount + (nextFollowing ? 1 : -1));
    triggerLightImpact();
    dispatch({
      type: TOGGLE_FOLLOW_SUCCESS,
      payload: {
        merchant_id: merchantId,
        is_following: nextFollowing,
        followers_count: optimisticCount,
      },
    });
    try {
      const headers = await authHeaders();
      const res = await axios.post(
        toggle_follow_url,
        { merchant_id: merchantId },
        { headers },
      );
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({
          type: TOGGLE_FOLLOW_SUCCESS,
          payload: {
            merchant_id: merchantId,
            is_following: res.data.data.is_following,
            followers_count: res.data.data.followers_count,
          },
        });
      } else {
        dispatch({
          type: TOGGLE_FOLLOW_SUCCESS,
          payload: {
            merchant_id: merchantId,
            is_following: prevFollowing,
            followers_count: prevCount,
          },
        });
      }
    } catch (err) {
      console.log('toggle_follow error:', err);
      dispatch({
        type: TOGGLE_FOLLOW_SUCCESS,
        payload: {
          merchant_id: merchantId,
          is_following: prevFollowing,
          followers_count: prevCount,
        },
      });
    }
  };

  const SubmitReview = async (payload, props) => {
    dispatch({ type: ADD_REVIEW_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(add_review_url, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: ADD_REVIEW_SUCCESS, payload: res.data.data });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Review Submitted',
          textBody: 'Thank you for sharing your feedback!',
        });
      } else {
        dispatch({ type: ADD_REVIEW_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Error',
          textBody: res.data?.message || 'Unable to submit review',
        });
      }
    } catch (err) {
      console.log('submit_review error:', err);
      dispatch({ type: ADD_REVIEW_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Unable to submit review',
      });
    }
  };

  const ReportOffer = async (payload, props) => {
    dispatch({ type: REPORT_OFFER_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(report_offer_url, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: REPORT_OFFER_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Report Submitted',
          textBody: 'Our moderation team will review this shortly.',
        });
        return true;
      }
      dispatch({ type: REPORT_OFFER_ERROR });
      return false;
    } catch (err) {
      console.log('report_offer error:', err);
      dispatch({ type: REPORT_OFFER_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Failed to submit report',
      });
      return false;
    }
  };

  const FetchBrandOffers = async (force = false) => {
    const cached = !force ? await getCached('brand_offers_v2', 2 * 60 * 1000) : null;
    if (cached) {
      dispatch({ type: GET_BRAND_OFFERS_SUCCESS, payload: cached.data });
      if (cached.isFresh) return;
    } else {
      dispatch({ type: GET_BRAND_OFFERS_BEGIN });
    }
    try {
      const headers = await authHeaders();
      const res = await axios.get(get_brand_offers_url, { headers });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        await setCached('brand_offers_v2', res.data.data);
        dispatch({ type: GET_BRAND_OFFERS_SUCCESS, payload: res.data.data });
      } else if (!cached) {
        dispatch({ type: GET_BRAND_OFFERS_ERROR });
      }
    } catch (err) {
      console.log('brand_offers error:', err);
      if (!cached) {
        dispatch({ type: GET_BRAND_OFFERS_ERROR });
      }
    }
  };

  const FetchMerchantsList = async (params = {}, force = false) => {
    const cacheKey = `merchants_v2:${JSON.stringify(params)}`;
    const cached = !force ? await getCached(cacheKey, 60 * 1000) : null;
    if (cached) {
      dispatch({ type: 'GET_MERCHANTS_LIST_SUCCESS', payload: cached.data });
      if (cached.isFresh) return;
    } else {
      dispatch({ type: 'GET_MERCHANTS_LIST_BEGIN' });
    }
    try {
      const headers = await authHeaders();
      const res = await axios.get(get_merchant_detail_url.replace(/\/$/, ''), {
        headers,
        params,
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        await setCached(cacheKey, res.data.data);
        dispatch({ type: 'GET_MERCHANTS_LIST_SUCCESS', payload: res.data.data });
      } else if (!cached) {
        dispatch({ type: 'GET_MERCHANTS_LIST_ERROR' });
      }
    } catch (err) {
      console.log('merchants_list error:', err);
      if (!cached) {
        dispatch({ type: 'GET_MERCHANTS_LIST_ERROR' });
      }
    }
  };

  return (
    <OfferContext.Provider
      value={{
        ...state,
        FetchHomeFeed,
        SearchOffers,
        FetchOfferDetail,
        FetchMerchantDetail,
        ToggleFavorite,
        ToggleFollowMerchant,
        SubmitReview,
        ReportOffer,
        FetchBrandOffers,
        FetchMerchantsList,
      }}>
      {children}
    </OfferContext.Provider>
  );
};

export const useOfferContext = () => useContext(OfferContext);
