import React, { useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import merchant_reducer from '../reducer/merchant_reducer';
import { useLoginContext } from './login_context';
import {
  ACCEPT_HEADER,
  merchant_register_url,
  merchant_dashboard_url,
  merchant_profile_url,
  merchant_campaigns_url,
  merchant_campaign_toggle_url,
  merchant_validate_qr_url,
  merchant_confirm_redemption_url,
  merchant_staff_url,
  merchant_staff_invitations_url,
} from '../Utils/baseUrl';
import {
  MERCHANT_REGISTER_BEGIN,
  MERCHANT_REGISTER_SUCCESS,
  MERCHANT_REGISTER_ERROR,
  GET_MERCHANT_DASHBOARD_BEGIN,
  GET_MERCHANT_DASHBOARD_SUCCESS,
  GET_MERCHANT_DASHBOARD_ERROR,
  GET_MERCHANT_CAMPAIGNS_BEGIN,
  GET_MERCHANT_CAMPAIGNS_SUCCESS,
  GET_MERCHANT_CAMPAIGNS_ERROR,
  SAVE_CAMPAIGN_BEGIN,
  SAVE_CAMPAIGN_SUCCESS,
  SAVE_CAMPAIGN_ERROR,
  TOGGLE_CAMPAIGN_STATUS_BEGIN,
  TOGGLE_CAMPAIGN_STATUS_SUCCESS,
  TOGGLE_CAMPAIGN_STATUS_ERROR,
  VALIDATE_QR_BEGIN,
  VALIDATE_QR_SUCCESS,
  VALIDATE_QR_ERROR,
  CLEAR_QR_VALIDATION,
  CONFIRM_REDEMPTION_BEGIN,
  CONFIRM_REDEMPTION_SUCCESS,
  CONFIRM_REDEMPTION_ERROR,
  GET_MERCHANT_STAFF_BEGIN,
  GET_MERCHANT_STAFF_SUCCESS,
  GET_MERCHANT_STAFF_ERROR,
  ADD_MERCHANT_STAFF_BEGIN,
  ADD_MERCHANT_STAFF_SUCCESS,
  ADD_MERCHANT_STAFF_ERROR,
  UPDATE_MERCHANT_STAFF_BEGIN,
  UPDATE_MERCHANT_STAFF_SUCCESS,
  UPDATE_MERCHANT_STAFF_ERROR,
  REMOVE_MERCHANT_STAFF_BEGIN,
  REMOVE_MERCHANT_STAFF_SUCCESS,
  REMOVE_MERCHANT_STAFF_ERROR,
  GET_STAFF_INVITATIONS_BEGIN,
  GET_STAFF_INVITATIONS_SUCCESS,
  GET_STAFF_INVITATIONS_ERROR,
  RESPOND_STAFF_INVITATION_BEGIN,
  RESPOND_STAFF_INVITATION_SUCCESS,
  RESPOND_STAFF_INVITATION_ERROR,
  UPDATE_MERCHANT_PROFILE_BEGIN,
  UPDATE_MERCHANT_PROFILE_SUCCESS,
  UPDATE_MERCHANT_PROFILE_ERROR,
  RESET_USER_SCOPED_STATE,
} from '../Utils/actions';

const MerchantContext = React.createContext();

const initialState = {
  register_merchant_loading: false,
  dashboard_loading: false,
  dashboard: null,
  merchant_profile: null,
  recent_activity: [],
  campaigns_loading: false,
  campaigns_array: [],
  save_campaign_loading: false,
  toggle_campaign_loading: false,
  validate_qr_loading: false,
  qr_validation_result: null,
  qr_validation_error: null,
  confirm_redemption_loading: false,
  last_redemption: null,
  staff_loading: false,
  staff_array: [],
  add_staff_loading: false,
  update_staff_loading: false,
  remove_staff_loading: false,
  staff_invitations_loading: false,
  staff_invitations: [],
  respond_invitation_loading: false,
  update_profile_loading: false,
};

export const Merchantprovider = ({ children }) => {
  const [state, dispatch] = useReducer(merchant_reducer, initialState);
  const { setLogout, user_info, RefreshProfile } = useLoginContext();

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

  const RegisterMerchant = async (payload, props) => {
    dispatch({ type: MERCHANT_REGISTER_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(merchant_register_url, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: MERCHANT_REGISTER_SUCCESS, payload: res.data.data });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Application Submitted',
          textBody: 'Your merchant profile is pending admin verification.',
        });
        if (props?.navigation?.replace) {
          props.navigation.replace('MainTab');
        }
        return true;
      }
      dispatch({ type: MERCHANT_REGISTER_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: res.data?.message || 'Registration failed',
      });
      return false;
    } catch (err) {
      console.log('merchant_register error:', err);
      dispatch({ type: MERCHANT_REGISTER_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Merchant registration failed',
      });
      return false;
    }
  };

  const FetchMerchantDashboard = async props => {
    dispatch({ type: GET_MERCHANT_DASHBOARD_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(merchant_dashboard_url, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_MERCHANT_DASHBOARD_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_MERCHANT_DASHBOARD_ERROR });
      }
    } catch (err) {
      console.log('merchant_dashboard error:', err);
      dispatch({ type: GET_MERCHANT_DASHBOARD_ERROR });
    }
  };

  const FetchMerchantCampaigns = async props => {
    dispatch({ type: GET_MERCHANT_CAMPAIGNS_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(merchant_campaigns_url, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_MERCHANT_CAMPAIGNS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_MERCHANT_CAMPAIGNS_ERROR });
      }
    } catch (err) {
      console.log('merchant_campaigns error:', err);
      dispatch({ type: GET_MERCHANT_CAMPAIGNS_ERROR });
    }
  };

  const SaveCampaign = async (payload, campaignId, props) => {
    dispatch({ type: SAVE_CAMPAIGN_BEGIN });
    try {
      const headers = await authHeaders();
      const res = campaignId
        ? await axios.put(`${merchant_campaigns_url}/${campaignId}`, payload, { headers })
        : await axios.post(merchant_campaigns_url, payload, { headers });

      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: SAVE_CAMPAIGN_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Saved',
          textBody: res.data?.message || 'Campaign saved successfully',
        });
        await FetchMerchantCampaigns(props);
        if (props?.navigation?.goBack) {
          props.navigation.goBack();
        }
      } else {
        dispatch({ type: SAVE_CAMPAIGN_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Error',
          textBody: res.data?.message || 'Failed to save campaign',
        });
      }
    } catch (err) {
      console.log('save_campaign error:', err);
      dispatch({ type: SAVE_CAMPAIGN_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Failed to save campaign',
      });
    }
  };

  const ToggleCampaignStatus = async (campaignId, status, props) => {
    dispatch({ type: TOGGLE_CAMPAIGN_STATUS_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(
        merchant_campaign_toggle_url,
        { campaign_id: campaignId, status },
        { headers },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: TOGGLE_CAMPAIGN_STATUS_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Updated',
          textBody: `Campaign is now ${status}`,
        });
        FetchMerchantCampaigns(props);
      } else {
        dispatch({ type: TOGGLE_CAMPAIGN_STATUS_ERROR });
      }
    } catch (err) {
      console.log('toggle_campaign error:', err);
      dispatch({ type: TOGGLE_CAMPAIGN_STATUS_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Could not update campaign status',
      });
    }
  };

  const ValidateCouponQR = async (qrToken, props) => {
    dispatch({ type: VALIDATE_QR_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(
        merchant_validate_qr_url,
        { qr_token: qrToken },
        { headers },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: VALIDATE_QR_SUCCESS, payload: res.data.data });
      } else {
        dispatch({
          type: VALIDATE_QR_ERROR,
          payload: res.data?.message || 'Invalid coupon',
        });
      }
    } catch (err) {
      console.log('validate_qr error:', err);
      dispatch({
        type: VALIDATE_QR_ERROR,
        payload: err.response?.data?.message || 'Coupon validation failed',
      });
    }
  };

  const ConfirmCouponRedemption = async (qrToken, purchaseAmount, props) => {
    dispatch({ type: CONFIRM_REDEMPTION_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(
        merchant_confirm_redemption_url,
        { qr_token: qrToken, purchase_amount: Number(purchaseAmount) },
        { headers },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return null;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: CONFIRM_REDEMPTION_SUCCESS, payload: res.data.data });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Redeemed!',
          textBody: res.data?.message || 'Coupon redeemed successfully',
        });
        FetchMerchantDashboard(props);
        return res.data.data;
      } else {
        dispatch({ type: CONFIRM_REDEMPTION_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Redemption Failed',
          textBody: res.data?.message || 'Could not confirm redemption',
        });
        return null;
      }
    } catch (err) {
      console.log('confirm_redemption error:', err);
      dispatch({ type: CONFIRM_REDEMPTION_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Redemption Failed',
        textBody: err.response?.data?.message || 'Could not confirm redemption',
      });
      return null;
    }
  };

  const ClearQRValidation = () => {
    dispatch({ type: CLEAR_QR_VALIDATION });
  };

  const FetchMerchantStaff = async props => {
    dispatch({ type: GET_MERCHANT_STAFF_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(merchant_staff_url, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_MERCHANT_STAFF_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_MERCHANT_STAFF_ERROR });
      }
    } catch (err) {
      console.log('staff error:', err);
      dispatch({ type: GET_MERCHANT_STAFF_ERROR });
    }
  };

  const AddMerchantStaff = async (payload, props) => {
    dispatch({ type: ADD_MERCHANT_STAFF_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(merchant_staff_url, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: ADD_MERCHANT_STAFF_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Invitation Sent',
          textBody: res.data?.message || 'Staff invitation sent. Waiting for user consent.',
        });
        FetchMerchantStaff(props);
      } else {
        dispatch({ type: ADD_MERCHANT_STAFF_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Error',
          textBody: res.data?.message || 'Could not add staff',
        });
      }
    } catch (err) {
      console.log('add_staff error:', err);
      dispatch({ type: ADD_MERCHANT_STAFF_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Could not add staff',
      });
    }
  };

  const UpdateMerchantStaff = async (staffId, payload, props) => {
    dispatch({ type: UPDATE_MERCHANT_STAFF_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.put(`${merchant_staff_url}/${staffId}`, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: UPDATE_MERCHANT_STAFF_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Staff Updated',
          textBody: res.data?.message || 'Staff role updated',
        });
        FetchMerchantStaff(props);
        return true;
      }
      dispatch({ type: UPDATE_MERCHANT_STAFF_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: res.data?.message || 'Could not update staff',
      });
      return false;
    } catch (err) {
      console.log('update_staff error:', err);
      dispatch({ type: UPDATE_MERCHANT_STAFF_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Could not update staff',
      });
      return false;
    }
  };

  const RemoveMerchantStaff = async (staffId, props) => {
    dispatch({ type: REMOVE_MERCHANT_STAFF_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.delete(`${merchant_staff_url}/${staffId}`, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: REMOVE_MERCHANT_STAFF_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Removed',
          textBody: res.data?.message || 'Staff member removed',
        });
        FetchMerchantStaff(props);
        return true;
      }
      dispatch({ type: REMOVE_MERCHANT_STAFF_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: res.data?.message || 'Could not remove staff',
      });
      return false;
    } catch (err) {
      console.log('remove_staff error:', err);
      dispatch({ type: REMOVE_MERCHANT_STAFF_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Could not remove staff',
      });
      return false;
    }
  };

  const FetchStaffInvitations = async props => {
    dispatch({ type: GET_STAFF_INVITATIONS_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.get(merchant_staff_invitations_url, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_STAFF_INVITATIONS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_STAFF_INVITATIONS_ERROR });
      }
    } catch (err) {
      console.log('staff_invitations error:', err);
      dispatch({ type: GET_STAFF_INVITATIONS_ERROR });
    }
  };

  const RespondStaffInvitation = async (invitationId, action, props) => {
    dispatch({ type: RESPOND_STAFF_INVITATION_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.post(
        `${merchant_staff_invitations_url}/${invitationId}/respond`,
        { action },
        { headers },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: RESPOND_STAFF_INVITATION_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: action === 'accept' ? 'Invitation Accepted' : 'Invitation Declined',
          textBody: res.data?.message || 'Response recorded',
        });
        await FetchStaffInvitations(props);
        await RefreshProfile();
        return true;
      }
      dispatch({ type: RESPOND_STAFF_INVITATION_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: res.data?.message || 'Could not respond to invitation',
      });
      return false;
    } catch (err) {
      console.log('respond_staff_invitation error:', err);
      dispatch({ type: RESPOND_STAFF_INVITATION_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Could not respond to invitation',
      });
      return false;
    }
  };

  const UpdateMerchantProfile = async (payload, props) => {
    dispatch({ type: UPDATE_MERCHANT_PROFILE_BEGIN });
    try {
      const headers = await authHeaders();
      const res = await axios.put(merchant_profile_url, payload, { headers });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: UPDATE_MERCHANT_PROFILE_SUCCESS, payload: res.data.data });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Saved',
          textBody: 'Business profile updated',
        });
      } else {
        dispatch({ type: UPDATE_MERCHANT_PROFILE_ERROR });
      }
    } catch (err) {
      console.log('update_merchant_profile error:', err);
      dispatch({ type: UPDATE_MERCHANT_PROFILE_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Failed to update business profile',
      });
    }
  };

  return (
    <MerchantContext.Provider
      value={{
        ...state,
        RegisterMerchant,
        FetchMerchantDashboard,
        FetchMerchantCampaigns,
        SaveCampaign,
        ToggleCampaignStatus,
        ValidateCouponQR,
        ConfirmCouponRedemption,
        ClearQRValidation,
        FetchMerchantStaff,
        AddMerchantStaff,
        UpdateMerchantStaff,
        RemoveMerchantStaff,
        FetchStaffInvitations,
        RespondStaffInvitation,
        UpdateMerchantProfile,
      }}>
      {children}
    </MerchantContext.Provider>
  );
};

export const useMerchantContext = () => useContext(MerchantContext);
