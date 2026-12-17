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

const basic_reducer = (state, action) => {
  switch (action.type) {
    case GET_CATEGORIES_BEGIN:
      return { ...state, categories_loading: true };
    case GET_CATEGORIES_SUCCESS:
      return { ...state, categories_array: action.payload || [], categories_loading: false };
    case GET_CATEGORIES_ERROR:
      return { ...state, categories_array: [], categories_loading: false };

    case GET_CITIES_BEGIN:
      return { ...state, cities_loading: true };
    case GET_CITIES_SUCCESS:
      return { ...state, cities_array: action.payload || [], cities_loading: false };
    case GET_CITIES_ERROR:
      return { ...state, cities_array: [], cities_loading: false };

    case SET_SELECTED_LOCATION:
      return { ...state, selected_location: action.payload };

    case GET_NOTIFICATIONS_BEGIN:
      return { ...state, notifications_loading: true };
    case GET_NOTIFICATIONS_SUCCESS:
      return {
        ...state,
        notifications_array: action.payload || [],
        notifications_loading: false,
      };
    case GET_NOTIFICATIONS_ERROR:
      return { ...state, notifications_array: [], notifications_loading: false };

    case MARK_NOTIFICATION_READ_SUCCESS:
      return {
        ...state,
        notifications_array: state.notifications_array.map(n =>
          !action.payload || n.id === action.payload ? { ...n, is_read: 1 } : n,
        ),
      };

    case SET_THEME_MODE:
      return {
        ...state,
        theme_mode: action.payload === 'light' ? 'light' : 'dark',
      };

    default:
      return { ...state };
  }
};

export default basic_reducer;
