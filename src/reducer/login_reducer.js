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

const login_reducer = (state, action) => {
  switch (action.type) {
    case LOGIN_BEGIN:
      return { ...state, login_loading: true };
    case LOGIN_SUCCESS:
      return {
        ...state,
        login_loading: false,
        user_info: action.payload.user,
        token: action.payload.token,
        is_logged_in: true,
      };
    case LOGIN_ERROR:
      return { ...state, login_loading: false };

    case REGISTER_BEGIN:
      return { ...state, register_loading: true };
    case REGISTER_SUCCESS:
      return {
        ...state,
        register_loading: false,
        user_info: action.payload.user,
        token: action.payload.token,
        is_logged_in: true,
      };
    case REGISTER_ERROR:
      return { ...state, register_loading: false };

    case UPDATE_PROFILE_BEGIN:
      return { ...state, profile_loading: true };
    case UPDATE_PROFILE_SUCCESS:
      return {
        ...state,
        profile_loading: false,
        user_info: action.payload,
      };
    case UPDATE_PROFILE_ERROR:
      return { ...state, profile_loading: false };

    case CHANGE_PASSWORD_BEGIN:
      return { ...state, password_loading: true };
    case CHANGE_PASSWORD_SUCCESS:
    case CHANGE_PASSWORD_ERROR:
      return { ...state, password_loading: false };

    case UPDATE_INTERESTS_BEGIN:
      return { ...state, interests_loading: true };
    case UPDATE_INTERESTS_SUCCESS:
      return {
        ...state,
        interests_loading: false,
        user_info: {
          ...(state.user_info || {}),
          interests: action.payload,
        },
      };
    case UPDATE_INTERESTS_ERROR:
      return { ...state, interests_loading: false };

    case LOGOUT_SUCCESS:
      return {
        ...state,
        user_info: null,
        token: null,
        is_logged_in: false,
        login_loading: false,
      };

    default:
      return { ...state };
  }
};

export default login_reducer;
