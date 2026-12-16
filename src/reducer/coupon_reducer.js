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

const coupon_reducer = (state, action) => {
  switch (action.type) {
    case CLAIM_COUPON_BEGIN:
      return { ...state, claim_loading: true };
    case CLAIM_COUPON_SUCCESS: {
      const claimed = action.payload || null;
      const prevActive = state.wallet?.active || [];
      const nextActive = claimed
        ? [claimed, ...prevActive.filter(c => String(c.id) !== String(claimed.id))]
        : prevActive;
      return {
        ...state,
        claim_loading: false,
        last_claimed_coupon: claimed,
        wallet: {
          ...(state.wallet || { active: [], redeemed: [], expired: [] }),
          active: nextActive,
        },
      };
    }
    case CLAIM_COUPON_ERROR:
      return { ...state, claim_loading: false };

    case GET_WALLET_BEGIN:
      return { ...state, wallet_loading: true };
    case GET_WALLET_SUCCESS:
      return {
        ...state,
        wallet_loading: false,
        wallet_loaded: true,
        wallet: action.payload || { active: [], redeemed: [], expired: [] },
      };
    case GET_WALLET_ERROR:
      return {
        ...state,
        wallet_loading: false,
        wallet_loaded: true,
        wallet: { active: [], redeemed: [], expired: [] },
      };

    case GET_COUPON_DETAIL_BEGIN:
      return { ...state, coupon_detail_loading: true };
    case GET_COUPON_DETAIL_SUCCESS:
      return {
        ...state,
        coupon_detail_loading: false,
        selected_coupon: action.payload || null,
      };
    case GET_COUPON_DETAIL_ERROR:
      return { ...state, coupon_detail_loading: false, selected_coupon: null };

    case GET_SAVINGS_BEGIN:
      return { ...state, savings_loading: true };
    case GET_SAVINGS_SUCCESS:
      return {
        ...state,
        savings_loading: false,
        savings_loaded: true,
        savings_summary: action.payload || {
          total_saved: 0,
          redeemed_count: 0,
          recent_savings: [],
          history: [],
        },
      };
    case GET_SAVINGS_ERROR:
      return { ...state, savings_loading: false, savings_loaded: true };

    case RESET_USER_SCOPED_STATE:
      return {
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

    default:
      return { ...state };
  }
};

export default coupon_reducer;
