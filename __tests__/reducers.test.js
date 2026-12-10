import login_reducer from '../src/reducer/login_reducer';
import coupon_reducer from '../src/reducer/coupon_reducer';
import merchant_reducer from '../src/reducer/merchant_reducer';
import basic_reducer from '../src/reducer/basic_reducer';
import {
  LOGIN_BEGIN,
  LOGIN_SUCCESS,
  LOGOUT_SUCCESS,
  CLAIM_COUPON_BEGIN,
  CLAIM_COUPON_SUCCESS,
  GET_WALLET_SUCCESS,
  VALIDATE_QR_SUCCESS,
  CONFIRM_REDEMPTION_SUCCESS,
  RESET_USER_SCOPED_STATE,
  SET_THEME_MODE,
} from '../src/Utils/actions';

describe('Context Reducers', () => {
  test('login_reducer handles login and logout', () => {
    const start = { login_loading: false, user_info: null, token: null, is_logged_in: false };
    const loading = login_reducer(start, { type: LOGIN_BEGIN });
    expect(loading.login_loading).toBe(true);

    const loggedIn = login_reducer(loading, {
      type: LOGIN_SUCCESS,
      payload: { user: { id: 1, role: 'customer' }, token: 'jwt-token' },
    });
    expect(loggedIn.login_loading).toBe(false);
    expect(loggedIn.is_logged_in).toBe(true);
    expect(loggedIn.user_info.role).toBe('customer');

    const loggedOut = login_reducer(loggedIn, { type: LOGOUT_SUCCESS });
    expect(loggedOut.is_logged_in).toBe(false);
    expect(loggedOut.token).toBeNull();
  });

  test('coupon_reducer handles claiming and wallet updates', () => {
    const start = { claim_loading: false, last_claimed_coupon: null, wallet: { active: [], redeemed: [], expired: [] } };
    const claiming = coupon_reducer(start, { type: CLAIM_COUPON_BEGIN });
    expect(claiming.claim_loading).toBe(true);

    const claimed = coupon_reducer(claiming, {
      type: CLAIM_COUPON_SUCCESS,
      payload: { id: 10, coupon_code: 'LJ-1-ABC' },
    });
    expect(claimed.claim_loading).toBe(false);
    expect(claimed.last_claimed_coupon.coupon_code).toBe('LJ-1-ABC');

    const walletState = coupon_reducer(claimed, {
      type: GET_WALLET_SUCCESS,
      payload: { active: [{ id: 10 }], redeemed: [], expired: [] },
    });
    expect(walletState.wallet.active).toHaveLength(1);
  });

  test('merchant_reducer clears validation result on redemption confirmation', () => {
    const start = { qr_validation_result: null, last_redemption: null };
    const validated = merchant_reducer(start, {
      type: VALIDATE_QR_SUCCESS,
      payload: { coupon_id: 5, qr_token: 'lj_123' },
    });
    expect(validated.qr_validation_result.coupon_id).toBe(5);

    const confirmed = merchant_reducer(validated, {
      type: CONFIRM_REDEMPTION_SUCCESS,
      payload: { id: 99, actual_discount: 90 },
    });
    expect(confirmed.qr_validation_result).toBeNull();
    expect(confirmed.last_redemption.actual_discount).toBe(90);

    const reset = merchant_reducer(
      { ...confirmed, merchant_profile: { business_name: 'Old Biz' }, dashboard: { total_views: 5 } },
      { type: RESET_USER_SCOPED_STATE },
    );
    expect(reset.merchant_profile).toBeNull();
    expect(reset.dashboard).toBeNull();
  });

  test('basic_reducer toggles theme mode between dark and light', () => {
    const start = { theme_mode: 'dark' };
    const light = basic_reducer(start, { type: SET_THEME_MODE, payload: 'light' });
    expect(light.theme_mode).toBe('light');
    const dark = basic_reducer(light, { type: SET_THEME_MODE, payload: 'dark' });
    expect(dark.theme_mode).toBe('dark');
  });
});
