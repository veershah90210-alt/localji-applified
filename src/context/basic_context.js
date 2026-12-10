import React, { useContext, useEffect, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import basic_reducer from '../reducer/basic_reducer';
import { getThemeColors } from '../Utils/colors';
import { useLoginContext } from './login_context';
import {
  ACCEPT_HEADER,
  get_categories_url,
  get_cities_url,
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
  const { setLogout } = useLoginContext();

  useEffect(() => {
    AsyncStorage.getItem('theme_mode')
      .then(saved => {
        if (saved === 'light' || saved === 'dark') {
          dispatch({ type: SET_THEME_MODE, payload: saved });
        }
      })
      .catch(() => {});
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

  const FetchCities = async () => {
    dispatch({ type: GET_CITIES_BEGIN });
    try {
      const res = await axios.get(get_cities_url, {
        headers: { Accept: ACCEPT_HEADER },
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
        theme: getThemeColors(state.theme_mode),
        ToggleThemeMode,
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
