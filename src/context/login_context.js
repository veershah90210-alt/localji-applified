import React, { useContext, useEffect, useReducer, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import login_reducer from '../reducer/login_reducer';
import { invalidateCache } from '../Utils/cache';
import { resetToLogin } from '../Utils/navigationRef';
import {
  ACCEPT_HEADER,
  login_check_url,
  register_url,
  logout_url,
  refresh_token_url,
  profile_url,
  change_password_url,
  update_interests_url,
  delete_user_url,
} from '../Utils/baseUrl';
import {
  LOGIN_BEGIN,
  LOGIN_SUCCESS,
  LOGIN_ERROR,
  REGISTER_BEGIN,
  REGISTER_SUCCESS,
  REGISTER_ERROR,
  UPDATE_PROFILE_BEGIN,
  UPDATE_PROFILE_SUCCESS,
  UPDATE_PROFILE_ERROR,
  CHANGE_PASSWORD_BEGIN,
  CHANGE_PASSWORD_SUCCESS,
  CHANGE_PASSWORD_ERROR,
  UPDATE_INTERESTS_BEGIN,
  UPDATE_INTERESTS_SUCCESS,
  UPDATE_INTERESTS_ERROR,
  LOGOUT_SUCCESS,
} from '../Utils/actions';

const LoginContext = React.createContext();

const initialState = {
  login_loading: false,
  register_loading: false,
  profile_loading: false,
  password_loading: false,
  interests_loading: false,
  user_info: null,
  token: null,
  is_logged_in: false,
};

export const Loginprovider = ({ children }) => {
  const [state, dispatch] = useReducer(login_reducer, initialState);
  const refreshPromiseRef = useRef(null);
  const loggingOutRef = useRef(false);

  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      res => res,
      async err => {
        const originalRequest = err?.config;
        const status = err?.response?.status;
        const apiStatus = err?.response?.data?.status;
        if (
          status === 401 &&
          apiStatus === 'Token is Expired' &&
          originalRequest &&
          !originalRequest._retry &&
          !String(originalRequest.url || '').includes('auth/refresh') &&
          !String(originalRequest.url || '').includes('auth/logout')
        ) {
          originalRequest._retry = true;
          try {
            if (!refreshPromiseRef.current) {
              refreshPromiseRef.current = (async () => {
                const storedRefresh = await AsyncStorage.getItem('refresh_token');
                if (!storedRefresh) return null;
                const refreshRes = await axios.post(
                  refresh_token_url,
                  { refresh_token: storedRefresh },
                  { headers: { Accept: ACCEPT_HEADER } },
                );
                const data = refreshRes.data?.data;
                if (data?.token && data?.user) {
                  await persistSession(data.token, data.refresh_token, data.user);
                  dispatch({
                    type: LOGIN_SUCCESS,
                    payload: { user: data.user, token: data.token },
                  });
                  return data.token;
                }
                return null;
              })().finally(() => {
                refreshPromiseRef.current = null;
              });
            }
            const nextToken = await refreshPromiseRef.current;
            if (nextToken) {
              originalRequest.headers = {
                ...(originalRequest.headers || {}),
                Authorization: `Bearer ${nextToken}`,
              };
              return axios(originalRequest);
            }
          } catch (_refreshErr) {
            // Fall through to logout
          }

          if (!loggingOutRef.current) {
            loggingOutRef.current = true;
            await AsyncStorage.multiRemove(['token', 'refresh_token', 'user_info', 'islogin']);
            dispatch({ type: LOGOUT_SUCCESS });
            Toast.show({
              type: ALERT_TYPE.WARNING,
              title: 'Session Expired',
              textBody: 'Please sign in again to continue.',
            });
            setTimeout(() => {
              loggingOutRef.current = false;
            }, 1500);
          }
        }
        return Promise.reject(err);
      },
    );
    return () => {
      axios.interceptors.response.eject(interceptorId);
    };
  }, []);

  const persistSession = async (token, refreshToken, user) => {
    await AsyncStorage.setItem('token', token || '');
    if (refreshToken) {
      await AsyncStorage.setItem('refresh_token', refreshToken);
    }
    await AsyncStorage.setItem('user_info', JSON.stringify(user || {}));
    await AsyncStorage.setItem('islogin', 'true');
  };

  const restoreSession = async () => {
    const islogin = await AsyncStorage.getItem('islogin');
    const token = await AsyncStorage.getItem('token');
    const rawUser = await AsyncStorage.getItem('user_info');
    if (islogin === 'true' && token && rawUser) {
      const user = JSON.parse(rawUser);
      dispatch({ type: LOGIN_SUCCESS, payload: { user, token } });
      return user;
    }
    return null;
  };

  const setLogout = async props => {
    try {
      const Token = await AsyncStorage.getItem('token');
      if (Token) {
        await axios
          .post(
            logout_url,
            {},
            {
              headers: {
                Accept: ACCEPT_HEADER,
                Authorization: 'Bearer ' + Token,
              },
            },
          )
          .catch(() => {});
      }
    } catch (e) {
      console.log('logout error:', e);
    }
    await AsyncStorage.multiRemove(['token', 'refresh_token', 'user_info', 'islogin']);
    await invalidateCache();
    dispatch({ type: LOGOUT_SUCCESS });
    resetToLogin();
    if (props?.navigation?.reset) {
      props.navigation.reset({ index: 0, routes: [{ name: 'LoginScreen' }] });
    }
  };

  const LoginUser = async (payload, props) => {
    dispatch({ type: LOGIN_BEGIN });
    try {
      const res = await axios.post(login_check_url, payload, {
        headers: { Accept: ACCEPT_HEADER },
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        const { token, refresh_token, user } = res.data.data;
        await persistSession(token, refresh_token, user);
        dispatch({ type: LOGIN_SUCCESS, payload: { user, token } });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Welcome Back',
          textBody: res.data?.message || 'Signed in successfully',
        });
        props.navigation.replace('MainTab');
      } else {
        dispatch({ type: LOGIN_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Login Failed',
          textBody: res.data?.message || 'Invalid credentials',
        });
      }
    } catch (err) {
      console.log('login error:', err);
      dispatch({ type: LOGIN_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Unable to login. Please try again.',
      });
    }
  };

  const RegisterUser = async (payload, props) => {
    dispatch({ type: REGISTER_BEGIN });
    try {
      const res = await axios.post(register_url, payload, {
        headers: { Accept: ACCEPT_HEADER },
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        const { token, refresh_token, user } = res.data.data;
        await persistSession(token, refresh_token, user);
        dispatch({ type: REGISTER_SUCCESS, payload: { user, token } });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Account Created',
          textBody: res.data?.message || 'Welcome to Localji!',
        });
        if (user?.role === 'customer') {
          props.navigation.replace('OnboardingInterests');
        } else {
          props.navigation.replace('MainTab');
        }
      } else {
        dispatch({ type: REGISTER_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Registration Failed',
          textBody: res.data?.message || 'Could not register account',
        });
      }
    } catch (err) {
      console.log('register error:', err);
      dispatch({ type: REGISTER_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Registration failed',
      });
    }
  };

  const UpdateProfile = async (payload, props) => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: UPDATE_PROFILE_BEGIN });
    try {
      const res = await axios.put(profile_url, payload, {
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
        const updatedUser = res.data.data;
        await AsyncStorage.setItem('user_info', JSON.stringify(updatedUser));
        dispatch({ type: UPDATE_PROFILE_SUCCESS, payload: updatedUser });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Profile Updated',
          textBody: res.data?.message || 'Your profile has been saved',
        });
        if (props?.navigation?.goBack) {
          props.navigation.goBack();
        }
      } else {
        dispatch({ type: UPDATE_PROFILE_ERROR });
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: 'Error',
          textBody: res.data?.message || 'Update failed',
        });
      }
    } catch (err) {
      console.log('update_profile error:', err);
      dispatch({ type: UPDATE_PROFILE_ERROR });
      if (err.response?.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Update failed',
      });
    }
  };

  const UpdateInterests = async (categoryIds, props, goToMain = false) => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: UPDATE_INTERESTS_BEGIN });
    try {
      const res = await axios.post(
        update_interests_url,
        { category_ids: categoryIds },
        {
          headers: {
            Accept: ACCEPT_HEADER,
            Authorization: 'Bearer ' + Token,
          },
        },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: UPDATE_INTERESTS_SUCCESS, payload: res.data.data });
        const raw = await AsyncStorage.getItem('user_info');
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.interests = res.data.data;
          await AsyncStorage.setItem('user_info', JSON.stringify(parsed));
        }
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Preferences Saved',
          textBody: 'Your deal preferences have been updated',
        });
        if (goToMain) {
          props.navigation.replace('MainTab');
        } else if (props?.navigation?.goBack) {
          props.navigation.goBack();
        }
      } else {
        dispatch({ type: UPDATE_INTERESTS_ERROR });
      }
    } catch (err) {
      console.log('update_interests error:', err);
      dispatch({ type: UPDATE_INTERESTS_ERROR });
      if (err.response?.data?.status === 'Token is Expired') {
        setLogout(props);
      }
    }
  };

  const DeleteAccount = async props => {
    const Token = await AsyncStorage.getItem('token');
    try {
      const res = await axios.post(
        delete_user_url,
        {},
        {
          headers: {
            Accept: ACCEPT_HEADER,
            Authorization: 'Bearer ' + Token,
          },
        },
      );
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Account Deleted',
          textBody: 'Your account has been removed.',
        });
        await setLogout(props);
      }
    } catch (err) {
      console.log('delete_account error:', err);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Unable to delete account',
      });
    }
  };

  const RefreshProfile = async () => {
    try {
      const Token = await AsyncStorage.getItem('token');
      if (!Token) return null;
      const res = await axios.get(profile_url, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        const freshUser = res.data.data;
        await AsyncStorage.setItem('user_info', JSON.stringify(freshUser));
        dispatch({ type: LOGIN_SUCCESS, payload: { user: freshUser, token: Token } });
        return freshUser;
      }
    } catch (err) {
      console.log('refresh_profile error:', err);
    }
    return null;
  };

  const ChangePassword = async (payload, props) => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: CHANGE_PASSWORD_BEGIN });
    try {
      const res = await axios.post(change_password_url, payload, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      });
      if (res.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: CHANGE_PASSWORD_SUCCESS });
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: 'Password Updated',
          textBody: res.data?.message || 'Your password has been changed',
        });
        if (props?.navigation?.goBack) {
          props.navigation.goBack();
        }
        return true;
      }
      dispatch({ type: CHANGE_PASSWORD_ERROR });
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: res.data?.message || 'Unable to change password',
      });
      return false;
    } catch (err) {
      console.log('change_password error:', err);
      dispatch({ type: CHANGE_PASSWORD_ERROR });
      if (err.response?.data?.status === 'Token is Expired') {
        setLogout(props);
        return false;
      }
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: 'Error',
        textBody: err.response?.data?.message || 'Unable to change password',
      });
      return false;
    }
  };

  return (
    <LoginContext.Provider
      value={{
        ...state,
        restoreSession,
        LoginUser,
        RegisterUser,
        UpdateProfile,
        ChangePassword,
        UpdateInterests,
        DeleteAccount,
        RefreshProfile,
        setLogout,
      }}>
      {children}
    </LoginContext.Provider>
  );
};

export const useLoginContext = () => useContext(LoginContext);
