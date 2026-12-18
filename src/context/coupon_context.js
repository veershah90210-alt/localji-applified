import React, { useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import coupon_reducer from '../reducer/coupon_reducer';
import { useLoginContext } from './login_context';
import { getCached, invalidateCache, setCached } from '../Utils/cache';
import {
  ACCEPT_HEADER,
  claim_coupon_url,
  get_wallet_url,
  get_coupon_detail_url,
  get_savings_url,
} from '../Utils/baseUrl';
import {
  CLAIM_COUPON_BEGIN,
  CLAIM_COUPON_SUCCESS,
  CLAIM_COUPON_ERROR,
  GET_WALLET_BEGIN,
  GET_WALLET_SUCCESS,
  GET_WALLET_ERROR,
  GET_COUPON_DETAIL_BEGIN,
  GET_COUPON_DETAIL_SUCCESS,
  GET_COUPON_DETAIL_ERROR,
  GET_SAVINGS_BEGIN,
  GET_SAVINGS_SUCCESS,
  GET_SAVINGS_ERROR,
  RESET_USER_SCOPED_STATE,
} from '../Utils/actions';

const CouponContext = React.createContext();

const initialState = {
  claim_loading: false,
  last_claimed_coupon: null,
  wallet_loading: false,
  wallet_loaded: false,
  wallet: { active: [], redeemed: [], expired: [] },
  coupon_detail_loading: false,
  selected_coupon: null,
  savings_loading: false,
  savings_loaded: false,
  savings_summary: {
    total_saved: 0,
    redeemed_count: 0,
    recent_savings: [],
    history: [],
  },
};

export const Couponprovider = ({ children }) => {
  const [state, dispatch] = useReducer(coupon_reducer, initialState);
  const { setLogout, user_info } = useLoginContext();

  useEffect(() => {
    dispatch({ type: RESET_USER_SCOPED_STATE });
  }, [user_info?.id]);

  const ClaimCoupon = async (campaignId, props) => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: CLAIM_COUPON_BEGIN });
    try {
      const res = await axios.post(
        claim_coupon_url,
        { campaign_id: campaignId },
        {
          headers: {
            Accept: ACCEPT_HEADER,
            Authorization: 'Bearer ' + Token,
          },
        },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return null;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: CLAIM_COUPON_SUCCESS, payload: res.data.data });
        invalidateCache('wallet:');
        invalidateCache('home_v2:');
        invalidateCache('search_v2:');
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Coupon Claimed!',
          textBody: res.data?.message || 'Added to your Coupon Wallet',
        });
        return res.data.data;
      } else {
        dispatch({ type: CLAIM_COUPON_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Claim Failed',
          textBody: res.data?.message || 'Could not claim coupon',
        });
        return null;
      }
    } catch (err) {
      console.log('claim_coupon error:', err);
      dispatch({ type: CLAIM_COUPON_ERROR });
      if (err.response?.data?.status === 'Token is Expired') {
        setLogout(props);
        return null;
      }
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Cannot Claim',
        textBody: err.response?.data?.message || 'Coupon could not be claimed',
      });
      return null;
    }
  };

  const FetchWallet = async (props, force = false) => {
    const cacheKey = `wallet:${user_info?.id || 'anon'}`;
    const cached = !force ? await getCached(cacheKey, 60 * 1000) : null;
    if (cached) {
      dispatch({ type: GET_WALLET_SUCCESS, payload: cached.data });
      if (cached.isFresh) return;
    } else {
      dispatch({ type: GET_WALLET_BEGIN });
    }
    const Token = await AsyncStorage.getItem('token');
    try {
      const res = await axios.get(get_wallet_url, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        await setCached(cacheKey, res.data.data);
        dispatch({ type: GET_WALLET_SUCCESS, payload: res.data.data });
      } else if (!cached) {
        dispatch({ type: GET_WALLET_ERROR });
      }
    } catch (err) {
      console.log('fetch_wallet error:', err);
      if (!cached) {
        dispatch({ type: GET_WALLET_ERROR });
      }
    }
  };

  const FetchCouponDetail = async (couponId, props) => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: GET_COUPON_DETAIL_BEGIN });
    try {
      const res = await axios.get(`${get_coupon_detail_url}${couponId}`, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_COUPON_DETAIL_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_COUPON_DETAIL_ERROR });
      }
    } catch (err) {
      console.log('coupon_detail error:', err);
      dispatch({ type: GET_COUPON_DETAIL_ERROR });
    }
  };

  const FetchSavings = async props => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: GET_SAVINGS_BEGIN });
    try {
      const res = await axios.get(get_savings_url, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_SAVINGS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_SAVINGS_ERROR });
      }
    } catch (err) {
      console.log('fetch_savings error:', err);
      dispatch({ type: GET_SAVINGS_ERROR });
      if (err.response?.data?.status === 'Token is Expired') {
        setLogout(props);
      }
    }
  };

  return (
    <CouponContext.Provider
      value={{
        ...state,
        ClaimCoupon,
        FetchWallet,
        FetchCouponDetail,
        FetchSavings,
      }}>
      {children}
    </CouponContext.Provider>
  );
};

export const useCouponContext = () => useContext(CouponContext);
