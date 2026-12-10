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

const merchant_reducer = (state, action) => {
  switch (action.type) {
    case MERCHANT_REGISTER_BEGIN:
      return { ...state, register_merchant_loading: true };
    case MERCHANT_REGISTER_SUCCESS:
      return {
        ...state,
        register_merchant_loading: false,
        merchant_profile: action.payload || null,
      };
    case MERCHANT_REGISTER_ERROR:
      return { ...state, register_merchant_loading: false };

    case GET_MERCHANT_DASHBOARD_BEGIN:
      return { ...state, dashboard_loading: true };
    case GET_MERCHANT_DASHBOARD_SUCCESS:
      return {
        ...state,
        dashboard_loading: false,
        dashboard: action.payload?.analytics || null,
        merchant_profile: action.payload?.merchant || state.merchant_profile,
        recent_activity: action.payload?.recent_activity || [],
      };
    case GET_MERCHANT_DASHBOARD_ERROR:
      return {
        ...state,
        dashboard_loading: false,
        dashboard: null,
        merchant_profile: null,
        recent_activity: [],
      };

    case GET_MERCHANT_CAMPAIGNS_BEGIN:
      return { ...state, campaigns_loading: true };
    case GET_MERCHANT_CAMPAIGNS_SUCCESS:
      return { ...state, campaigns_loading: false, campaigns_array: action.payload || [] };
    case GET_MERCHANT_CAMPAIGNS_ERROR:
      return { ...state, campaigns_loading: false, campaigns_array: [] };

    case SAVE_CAMPAIGN_BEGIN:
      return { ...state, save_campaign_loading: true };
    case SAVE_CAMPAIGN_SUCCESS:
    case SAVE_CAMPAIGN_ERROR:
      return { ...state, save_campaign_loading: false };

    case TOGGLE_CAMPAIGN_STATUS_BEGIN:
      return { ...state, toggle_campaign_loading: true };
    case TOGGLE_CAMPAIGN_STATUS_SUCCESS:
    case TOGGLE_CAMPAIGN_STATUS_ERROR:
      return { ...state, toggle_campaign_loading: false };

    case VALIDATE_QR_BEGIN:
      return { ...state, validate_qr_loading: true, qr_validation_result: null, qr_validation_error: null };
    case VALIDATE_QR_SUCCESS:
      return {
        ...state,
        validate_qr_loading: false,
        qr_validation_result: action.payload,
        qr_validation_error: null,
      };
    case VALIDATE_QR_ERROR:
      return {
        ...state,
        validate_qr_loading: false,
        qr_validation_result: null,
        qr_validation_error: action.payload || 'Invalid coupon',
      };
    case CLEAR_QR_VALIDATION:
      return { ...state, qr_validation_result: null, qr_validation_error: null };

    case CONFIRM_REDEMPTION_BEGIN:
      return { ...state, confirm_redemption_loading: true };
    case CONFIRM_REDEMPTION_SUCCESS:
      return {
        ...state,
        confirm_redemption_loading: false,
        qr_validation_result: null,
        last_redemption: action.payload,
      };
    case CONFIRM_REDEMPTION_ERROR:
      return { ...state, confirm_redemption_loading: false };

    case GET_MERCHANT_STAFF_BEGIN:
      return { ...state, staff_loading: true };
    case GET_MERCHANT_STAFF_SUCCESS:
      return { ...state, staff_loading: false, staff_array: action.payload || [] };
    case GET_MERCHANT_STAFF_ERROR:
      return { ...state, staff_loading: false, staff_array: [] };

    case ADD_MERCHANT_STAFF_BEGIN:
      return { ...state, add_staff_loading: true };
    case ADD_MERCHANT_STAFF_SUCCESS:
    case ADD_MERCHANT_STAFF_ERROR:
      return { ...state, add_staff_loading: false };

    case UPDATE_MERCHANT_STAFF_BEGIN:
      return { ...state, update_staff_loading: true };
    case UPDATE_MERCHANT_STAFF_SUCCESS:
    case UPDATE_MERCHANT_STAFF_ERROR:
      return { ...state, update_staff_loading: false };

    case REMOVE_MERCHANT_STAFF_BEGIN:
      return { ...state, remove_staff_loading: true };
    case REMOVE_MERCHANT_STAFF_SUCCESS:
    case REMOVE_MERCHANT_STAFF_ERROR:
      return { ...state, remove_staff_loading: false };

    case GET_STAFF_INVITATIONS_BEGIN:
      return { ...state, staff_invitations_loading: true };
    case GET_STAFF_INVITATIONS_SUCCESS:
      return { ...state, staff_invitations_loading: false, staff_invitations: action.payload || [] };
    case GET_STAFF_INVITATIONS_ERROR:
      return { ...state, staff_invitations_loading: false, staff_invitations: [] };

    case RESPOND_STAFF_INVITATION_BEGIN:
      return { ...state, respond_invitation_loading: true };
    case RESPOND_STAFF_INVITATION_SUCCESS:
    case RESPOND_STAFF_INVITATION_ERROR:
      return { ...state, respond_invitation_loading: false };

    case UPDATE_MERCHANT_PROFILE_BEGIN:
      return { ...state, update_profile_loading: true };
    case UPDATE_MERCHANT_PROFILE_SUCCESS:
      return {
        ...state,
        update_profile_loading: false,
        merchant_profile: action.payload,
      };
    case UPDATE_MERCHANT_PROFILE_ERROR:
      return { ...state, update_profile_loading: false };

    case RESET_USER_SCOPED_STATE:
      return {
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

    default:
      return { ...state };
  }
};

export default merchant_reducer;
