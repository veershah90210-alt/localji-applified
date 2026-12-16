import React, { useContext, useEffect, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from '@react-native-community/geolocation';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import basic_reducer from '../reducer/basic_reducer';
import { getThemeColors } from '../Utils/colors';
import {
  checkLocationPermission,
  requestLocationPermission,
} from '../Utils/permissions';
import { getCached, setCached } from '../Utils/cache';
import { findNearestCity } from '../Utils/location';
import { useLoginContext } from './login_context';
import {
  ACCEPT_HEADER,
  get_categories_url,
  get_cities_url,
  resolve_location_url,
  get_notifications_url,
  mark_notification_read_url,
} from '../Utils/baseUrl';
import {
  GET_CATEGORIES_BEGIN,
  GET_CATEGORIES_SUCCESS,
  GET_CATEGORIES_ERROR,
  GET_CITIES_BEGIN,
  GET_CITIES_SUCCESS,
  GET_CITIES_ERROR,
  SET_SELECTED_LOCATION,
  GET_NOTIFICATIONS_BEGIN,
  GET_NOTIFICATIONS_SUCCESS,
  GET_NOTIFICATIONS_ERROR,
  MARK_NOTIFICATION_READ_SUCCESS,
  SET_THEME_MODE,
} from '../Utils/actions';

const BasicContext = React.createContext();

const initialState = {
  categories_array: [],
  categories_loading: false,
  cities_array: [],
  cities_loading: false,
  selected_location: {
    city: '',
    latitude: null,
    longitude: null,
    mode: 'none',
  },
  notifications_array: [],
  notifications_loading: false,
  theme_mode: 'light',
};

export const Basicprovider = ({ children }) => {
  const [state, dispatch] = useReducer(basic_reducer, initialState);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState('checking'); // 'checking' | 'granted' | 'denied' | 'gps_error'
  const locationStatusRef = useRef('checking');
  const { token, user_info, setLogout } = useLoginContext();

  const updateLocationStatus = next => {
    locationStatusRef.current = next;
    setLocationStatus(next);
  };

  useEffect(() => {
    AsyncStorage.getItem('theme_mode')
      .then(savedMode => {
        if (savedMode === 'dark' || savedMode === 'light') {
          dispatch({ type: SET_THEME_MODE, payload: savedMode });
        }
      })
      .catch(() => {});
    AsyncStorage.getItem('selected_location')
      .then(raw => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.city && parsed?.mode === 'gps' && parsed?.latitude != null) {
            dispatch({ type: SET_SELECTED_LOCATION, payload: parsed });
          }
        }
      })
      .catch(() => {});
    getCached('categories_v2', 5 * 60 * 1000)
      .then(cached => {
        if (cached?.data) {
          dispatch({ type: GET_CATEGORIES_SUCCESS, payload: cached.data });
        }
      })
      .catch(() => {});
  }, []);

  const ToggleThemeMode = async nextMode => {
    const mode = nextMode || (state.theme_mode === 'dark' ? 'light' : 'dark');
    dispatch({ type: SET_THEME_MODE, payload: mode });
    await AsyncStorage.setItem('theme_mode', mode).catch(() => {});
  };

  const FetchCategories = async (force = false) => {
    const cached = !force ? await getCached('categories_v2', 5 * 60 * 1000) : null;
    if (cached) {
      dispatch({ type: GET_CATEGORIES_SUCCESS, payload: cached.data });
      if (cached.isFresh) return;
    } else {
      dispatch({ type: GET_CATEGORIES_BEGIN });
    }
    try {
      const res = await axios.get(get_categories_url, {
        headers: { Accept: ACCEPT_HEADER },
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        await setCached('categories_v2', res.data.data);
        dispatch({ type: GET_CATEGORIES_SUCCESS, payload: res.data.data });
      } else if (!cached) {
        dispatch({ type: GET_CATEGORIES_ERROR });
      }
    } catch (err) {
      console.log('get_categories error:', err);
      if (!cached) {
        dispatch({ type: GET_CATEGORIES_ERROR });
      }
    }
  };

  const FetchCities = async (query = '') => {
    dispatch({ type: GET_CITIES_BEGIN });
    try {
      const res = await axios.get(get_cities_url, {
        headers: { Accept: ACCEPT_HEADER },
        params: query ? { q: query } : {},
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_CITIES_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_CITIES_ERROR });
      }
    } catch (err) {
      console.log('get_cities error:', err);
      dispatch({ type: GET_CITIES_ERROR });
    }
  };

  const SetLocation = locationObj => {
    dispatch({ type: SET_SELECTED_LOCATION, payload: locationObj });
    AsyncStorage.setItem('selected_location', JSON.stringify(locationObj)).catch(() => {});
  };

  const getPositionPromise = highAccuracy =>
    new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        pos => resolve(pos),
        err => reject(err),
        {
          enableHighAccuracy: highAccuracy,
          timeout: highAccuracy ? 6000 : 12000,
          maximumAge: highAccuracy ? 60000 : 300000,
        },
      );
    });

  const DetectAndPinpointCity = async (showFeedback = true) => {
    const granted = await requestLocationPermission();
    if (!granted) {
      updateLocationStatus('denied');
      if (showFeedback) {
        Toast.show({
          type: ALERT_TYPE.WARNING,
          title: 'Location Required',
          textBody: 'Location permission is required to use Localji.',
        });
      }
      return null;
    }

    setGpsLoading(true);
    try {
      let pos;
      try {
        // Network/Wi-Fi location resolves in <1s indoors; fall back to high-accuracy GPS if needed
        pos = await getPositionPromise(false);
      } catch (_netErr) {
        pos = await getPositionPromise(true);
      }

      const { latitude, longitude } = pos.coords;
      let resolved = null;

      try {
        const res = await axios.get(resolve_location_url, {
          headers: { Accept: ACCEPT_HEADER },
          params: { lat: latitude, lng: longitude },
        });
        if (res.data?.success === 1) {
          resolved = res.data.data;
        }
      } catch (_apiErr) {
        const localMatch = findNearestCity(latitude, longitude, state.cities_array);
        if (localMatch) {
          resolved = {
            matched: localMatch.matched,
            city: localMatch.matched ? localMatch.name : 'Nearby (GPS)',
            state: localMatch.matched ? localMatch.state : '',
            distance_km: localMatch.distance_km,
            latitude,
            longitude,
          };
        }
      }

      const nextLocation = {
        city: resolved?.city || 'Nearby (GPS)',
        state: resolved?.state || '',
        latitude,
        longitude,
        mode: 'gps',
        matched: Boolean(resolved?.matched),
        detected_at: Date.now(),
      };

      SetLocation(nextLocation);
      updateLocationStatus('granted');
      setGpsLoading(false);

      if (showFeedback) {
        if (nextLocation.matched) {
          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: 'City Pinpointed',
            textBody: `Detected your location in ${nextLocation.city}`,
          });
        } else {
          Toast.show({
            type: ALERT_TYPE.WARNING,
            title: 'Outside Mapped Cities',
            textBody: 'Showing deals near your current GPS coordinates.',
          });
        }
      }
      return nextLocation;
    } catch (_err) {
      setGpsLoading(false);
      if (locationStatusRef.current !== 'granted') {
        updateLocationStatus('gps_error');
      }
      if (showFeedback) {
        Toast.show({
          type: ALERT_TYPE.WARNING,
          title: 'GPS Unavailable',
          textBody: 'Please turn on device Location / GPS and try again.',
        });
      }
      return null;
    }
  };

  useEffect(() => {
    if (!token) {
      updateLocationStatus('checking');
      return;
    }
    const role = user_info?.role || 'customer';
    if (role === 'merchant' || role === 'admin') {
      updateLocationStatus('granted');
      return;
    }

    let mounted = true;
    const initLocation = async () => {
      const hasPerm = await checkLocationPermission();
      if (!mounted) return;
      if (!hasPerm) {
        updateLocationStatus('denied');
        return;
      }
      // If we already detected GPS location before, enter the app immediately
      // and refresh coordinates silently in the background (1-time detecting screen).
      try {
        const raw = await AsyncStorage.getItem('selected_location');
        const parsed = raw ? JSON.parse(raw) : null;
        if (
          parsed?.mode === 'gps' &&
          parsed?.latitude !== null &&
          parsed?.latitude !== undefined &&
          parsed?.longitude !== null &&
          parsed?.longitude !== undefined
        ) {
          dispatch({ type: SET_SELECTED_LOCATION, payload: parsed });
          updateLocationStatus('granted');
          // Only refresh GPS in background if cached detection is older than 10 minutes
          if (!parsed.detected_at || Date.now() - parsed.detected_at > 10 * 60 * 1000) {
            DetectAndPinpointCity(false);
          }
          return;
        }
      } catch (_e) {
        // Fall through to first-time detection
      }
      await DetectAndPinpointCity(false);
    };
    initLocation();

    const sub = AppState.addEventListener('change', async nextState => {
      if (nextState === 'active' && token && (user_info?.role || 'customer') === 'customer') {
        const hasPerm = await checkLocationPermission();
        if (hasPerm && locationStatusRef.current !== 'granted') {
          await DetectAndPinpointCity(false);
        } else if (!hasPerm) {
          updateLocationStatus('denied');
        }
      }
    });
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, [token, user_info?.role]);

  const FetchNotifications = async props => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: GET_NOTIFICATIONS_BEGIN });
    try {
      const res = await axios.get(get_notifications_url, {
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
        dispatch({ type: GET_NOTIFICATIONS_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_NOTIFICATIONS_ERROR });
      }
    } catch (err) {
      console.log('get_notifications error:', err);
      dispatch({ type: GET_NOTIFICATIONS_ERROR });
      if (err.response?.data?.status === 'Token is Expired') {
        setLogout(props);
      }
    }
  };

  const MarkNotificationRead = async (notificationId, props) => {
    const Token = await AsyncStorage.getItem('token');
    try {
      const res = await axios.post(
        mark_notification_read_url,
        { id: notificationId },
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
        dispatch({ type: MARK_NOTIFICATION_READ_SUCCESS, payload: notificationId });
      }
    } catch (err) {
      console.log('mark_notification_read error:', err);
    }
  };

  return (
    <BasicContext.Provider
      value={{
        ...state,
        gps_loading: gpsLoading,
        location_status: locationStatus,
        theme: getThemeColors(state.theme_mode),
        ToggleThemeMode,
        DetectAndPinpointCity,
        FetchCategories,
        FetchCities,
        SetLocation,
        FetchNotifications,
        MarkNotificationRead,
      }}>
      {children}
    </BasicContext.Provider>
  );
};

export const useBasicContext = () => useContext(BasicContext);
