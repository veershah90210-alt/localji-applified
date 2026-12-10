import React, { useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import admin_reducer from '../reducer/admin_reducer';
import { useLoginContext } from './login_context';
import {
  ACCEPT_HEADER,
  admin_analytics_url,
  admin_merchants_url,
  admin_merchant_status_url,
  admin_reports_url,
  admin_moderate_offer_url,
  admin_brand_offers_url,
  admin_categories_url,
  admin_audit_logs_url,
} from '../Utils/baseUrl';
import {
  GET_ADMIN_ANALYTICS_BEGIN,
  GET_ADMIN_ANALYTICS_SUCCESS,
  GET_ADMIN_ANALYTICS_ERROR,
  GET_ADMIN_MERCHANTS_BEGIN,
  GET_ADMIN_MERCHANTS_SUCCESS,
  GET_ADMIN_MERCHANTS_ERROR,
  UPDATE_MERCHANT_APPROVAL_BEGIN,
  UPDATE_MERCHANT_APPROVAL_SUCCESS,
  UPDATE_MERCHANT_APPROVAL_ERROR,
  GET_ADMIN_REPORTS_BEGIN,
  GET_ADMIN_REPORTS_SUCCESS,
  GET_ADMIN_REPORTS_ERROR,
  MODERATE_OFFER_BEGIN,
  MODERATE_OFFER_SUCCESS,
  MODERATE_OFFER_ERROR,
  SAVE_BRAND_OFFER_BEGIN,
  SAVE_BRAND_OFFER_SUCCESS,
  SAVE_BRAND_OFFER_ERROR,
  SAVE_CATEGORY_BEGIN,
  SAVE_CATEGORY_SUCCESS,
  SAVE_CATEGORY_ERROR,
  GET_ADMIN_AUDIT_LOGS_BEGIN,
  GET_ADMIN_AUDIT_LOGS_SUCCESS,
  GET_ADMIN_AUDIT_LOGS_ERROR,
  RESET_USER_SCOPED_STATE,
} from '../Utils/actions';

const AdminContext = React.createContext();

const initialState = {
  analytics_loading: false,
  analytics: null,
  merchants_loading: false,
  merchants_array: [],
  approval_loading: false,
  reports_loading: false,
  reports_array: [],
  moderate_loading: false,
  brand_offer_save_loading: false,
  category_save_loading: false,
  audit_logs_loading: false,
  audit_logs_array: [],
};

export const Adminprovider = ({ children }) => {
  const [state, dispatch] = useReducer(admin_reducer, initialState);
  const { setLogout, user_info } = useLoginContext();

  useEffect(() => {
    dispatch({ type: RESET_USER_SCOPED_STATE });
  }, [user_info?.id]);

  const authHeaders = async () => {
    const Token = await AsyncStorage.getItem('token');
    return {
      Accept: ACCEPT_HEADER,
      Authorization: 'Bearer ' + Token,
    };
  };

  const FetchAdminAnalytics = async props => {
    dispatch({ type: GET_ADMIN_ANALYTICS_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(admin_analytics_url, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_ADMIN_ANALYTICS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_ADMIN_ANALYTICS_ERROR });
      }
    } catch (err) {
      console.log('admin_analytics error:', err);
      dispatch({ type: GET_ADMIN_ANALYTICS_ERROR });
    }
  };

  const FetchAdminMerchants = async (statusFilter = '', props) => {
    dispatch({ type: GET_ADMIN_MERCHANTS_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(admin_merchants_url, {
        headers,
        params: statusFilter ? { status: statusFilter } : {},
      });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_ADMIN_MERCHANTS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_ADMIN_MERCHANTS_ERROR });
      }
    } catch (err) {
      console.log('admin_merchants error:', err);
      dispatch({ type: GET_ADMIN_MERCHANTS_ERROR });
    }
  };

  const UpdateMerchantStatus = async (merchantId, status, reason, props) => {
    dispatch({ type: UPDATE_MERCHANT_APPROVAL_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(
        admin_merchant_status_url,
        { merchant_id: merchantId, status, reason },
        { headers },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: UPDATE_MERCHANT_APPROVAL_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Merchant Updated',
          textBody: `Merchant status set to ${status}`,
        });
        FetchAdminMerchants('', props);
      } else {
        dispatch({ type: UPDATE_MERCHANT_APPROVAL_ERROR });
      }
    } catch (err) {
      console.log('update_merchant_status error:', err);
      dispatch({ type: UPDATE_MERCHANT_APPROVAL_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Unable to update merchant',
      });
    }
  };

  const FetchAdminReports = async props => {
    dispatch({ type: GET_ADMIN_REPORTS_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(admin_reports_url, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_ADMIN_REPORTS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_ADMIN_REPORTS_ERROR });
      }
    } catch (err) {
      console.log('admin_reports error:', err);
      dispatch({ type: GET_ADMIN_REPORTS_ERROR });
    }
  };

  const ModerateOffer = async (payload, props) => {
    dispatch({ type: MODERATE_OFFER_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(admin_moderate_offer_url, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: MODERATE_OFFER_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Moderation Complete',
          textBody: res.data?.message || 'Action recorded',
        });
        FetchAdminReports(props);
      } else {
        dispatch({ type: MODERATE_OFFER_ERROR });
      }
    } catch (err) {
      console.log('moderate_offer error:', err);
      dispatch({ type: MODERATE_OFFER_ERROR });
    }
  };

  const SaveBrandOffer = async (payload, brandOfferId, props) => {
    dispatch({ type: SAVE_BRAND_OFFER_BEGIN });
    try {
      const headers = await authHeaders();
      const res = brandOfferId
        ? await axios.put(`${admin_brand_offers_url}/${brandOfferId}`, payload, { headers })
        : await axios.post(admin_brand_offers_url, payload, { headers });

      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: SAVE_BRAND_OFFER_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Saved',
          textBody: 'Brand offer saved successfully',
        });
        return true;
      }
      dispatch({ type: SAVE_BRAND_OFFER_ERROR });
      return false;
    } catch (err) {
      console.log('save_brand_offer error:', err);
      dispatch({ type: SAVE_BRAND_OFFER_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Failed to save brand offer',
      });
      return false;
    }
  };

  const SaveCategory = async (payload, props) => {
    dispatch({ type: SAVE_CATEGORY_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(admin_categories_url, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: SAVE_CATEGORY_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Category Saved',
          textBody: 'Category list updated',
        });
        return true;
      }
      dispatch({ type: SAVE_CATEGORY_ERROR });
      return false;
    } catch (err) {
      console.log('save_category error:', err);
      dispatch({ type: SAVE_CATEGORY_ERROR });
      return false;
    }
  };

  const FetchAuditLogs = async props => {
    dispatch({ type: GET_ADMIN_AUDIT_LOGS_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(admin_audit_logs_url, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_ADMIN_AUDIT_LOGS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_ADMIN_AUDIT_LOGS_ERROR });
      }
    } catch (err) {
      console.log('audit_logs error:', err);
      dispatch({ type: GET_ADMIN_AUDIT_LOGS_ERROR });
    }
  };

  return (
    <AdminContext.Provider
      value={{
        ...state,
        FetchAdminAnalytics,
        FetchAdminMerchants,
        UpdateMerchantStatus,
        FetchAdminReports,
        ModerateOffer,
        SaveBrandOffer,
        SaveCategory,
        FetchAuditLogs,
      }}>
      {children}
    </AdminContext.Provider>
  );
};

export const useAdminContext = () => useContext(AdminContext);
