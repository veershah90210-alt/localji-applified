import React, { useContext, useEffect, useReducer, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from '@react-native-community/geolocation';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import basic_reducer from '../reducer/basic_reducer';
import { getThemeColors } from '../Utils/colors';
import { requestLocationPermission } from '../Utils/permissions';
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
    city: 'Bengaluru',
    latitude: 12.9716,
    longitude: 77.5946,
    mode: 'manual',
  },
  notifications_array: [],
  notifications_loading: false,
  theme_mode: 'dark',
};

export const Basicprovider = ({ children }) => {
  const [state, dispatch] = useReducer(basic_reducer, initialState);
  const [gpsLoading, setGpsLoading] = useState(false);
  const { setLogout } = useLoginContext();

  useEffect(() => {
    AsyncStorage.getItem('theme_mode')
      .then(saved => {
        if (saved === 'light' || saved === 'dark') {
          dispatch({ type: SET_THEME_MODE, payload: saved });
        }
      })
      .catch(() => {});

    AsyncStorage.getItem('selected_location')
      .then(raw => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.city) {
            dispatch({ type: SET_SELECTED_LOCATION, payload: parsed });
            return;
          }
        }
        DetectAndPinpointCity(false);
      })
      .catch(() => {
        DetectAndPinpointCity(false);
      });
  }, []);

  const ToggleThemeMode = async nextMode => {
    const mode = nextMode || (state.theme_mode === 'dark' ? 'light' : 'dark');
    dispatch({ type: SET_THEME_MODE, payload: mode });
    await AsyncStorage.setItem('theme_mode', mode).catch(() => {});
  };

  const FetchCategories = async () => {
    dispatch({ type: GET_CATEGORIES_BEGIN });
    try {
      const res = await axios.get(get_categories_url, {
        headers: { Accept: ACCEPT_HEADER },
      });
      if (res.data?.success === 1 || res.data?.status === 'success') {
        dispatch({ type: GET_CATEGORIES_SUCCESS, payload: res.data.data });
      } else {
        dispatch({ type: GET_CATEGORIES_ERROR });
      }
    } catch (err) {
      console.log('get_categories error:', err);
      dispatch({ type: GET_CATEGORIES_ERROR });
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
          timeout: highAccuracy ? 10000 : 8000,
          maximumAge: 30000,
        },
      );
    });

  const DetectAndPinpointCity = async (showFeedback = true) => {
    const granted = await requestLocationPermission();
    if (!granted) {
      if (showFeedback) {
        Toast.show({
          type: ALERT_TYPE.WARNING,
          title: 'Location Denied',
          textBody: 'Please select your city manually from the dropdown.',
        });
      }
      return null;
    }

    setGpsLoading(true);
    try {
      let pos;
      try {
        pos = await getPositionPromise(true);
      } catch (_highAccErr) {
        pos = await getPositionPromise(false);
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
      };

      SetLocation(nextLocation);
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
            title: 'Outside Indian City Bounds',
            textBody: 'GPS coordinates are outside mapped Indian cities. You can pick a city manually.',
          });
        }
      }
      return nextLocation;
    } catch (_err) {
      setGpsLoading(false);
      if (showFeedback) {
        Toast.show({
          type: ALERT_TYPE.WARNING,
          title: 'GPS Unavailable',
          textBody: 'Unable to read GPS signal. Please select your city manually.',
        });
      }
      return null;
    }
  };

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
