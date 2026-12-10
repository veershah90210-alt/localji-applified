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

const admin_reducer = (state, action) => {
  switch (action.type) {
    case GET_ADMIN_ANALYTICS_BEGIN:
      return { ...state, analytics_loading: true };
    case GET_ADMIN_ANALYTICS_SUCCESS:
      return { ...state, analytics_loading: false, analytics: action.payload };
    case GET_ADMIN_ANALYTICS_ERROR:
      return { ...state, analytics_loading: false };

    case GET_ADMIN_MERCHANTS_BEGIN:
      return { ...state, merchants_loading: true };
    case GET_ADMIN_MERCHANTS_SUCCESS:
      return { ...state, merchants_loading: false, merchants_array: action.payload || [] };
    case GET_ADMIN_MERCHANTS_ERROR:
      return { ...state, merchants_loading: false, merchants_array: [] };

    case UPDATE_MERCHANT_APPROVAL_BEGIN:
      return { ...state, approval_loading: true };
    case UPDATE_MERCHANT_APPROVAL_SUCCESS:
    case UPDATE_MERCHANT_APPROVAL_ERROR:
      return { ...state, approval_loading: false };

    case GET_ADMIN_REPORTS_BEGIN:
      return { ...state, reports_loading: true };
    case GET_ADMIN_REPORTS_SUCCESS:
      return { ...state, reports_loading: false, reports_array: action.payload || [] };
    case GET_ADMIN_REPORTS_ERROR:
      return { ...state, reports_loading: false, reports_array: [] };

    case MODERATE_OFFER_BEGIN:
      return { ...state, moderate_loading: true };
    case MODERATE_OFFER_SUCCESS:
    case MODERATE_OFFER_ERROR:
      return { ...state, moderate_loading: false };

    case SAVE_BRAND_OFFER_BEGIN:
      return { ...state, brand_offer_save_loading: true };
    case SAVE_BRAND_OFFER_SUCCESS:
    case SAVE_BRAND_OFFER_ERROR:
      return { ...state, brand_offer_save_loading: false };

    case SAVE_CATEGORY_BEGIN:
      return { ...state, category_save_loading: true };
    case SAVE_CATEGORY_SUCCESS:
    case SAVE_CATEGORY_ERROR:
      return { ...state, category_save_loading: false };

    case GET_ADMIN_AUDIT_LOGS_BEGIN:
      return { ...state, audit_logs_loading: true };
    case GET_ADMIN_AUDIT_LOGS_SUCCESS:
      return { ...state, audit_logs_loading: false, audit_logs_array: action.payload || [] };
    case GET_ADMIN_AUDIT_LOGS_ERROR:
      return { ...state, audit_logs_loading: false, audit_logs_array: [] };

    case RESET_USER_SCOPED_STATE:
      return {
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

    default:
      return { ...state };
  }
};

export default admin_reducer;
