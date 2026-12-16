import React from 'react';
import Svg, { Path, Circle, Rect, Line, Polygon, Polyline } from 'react-native-svg';
import { useBasicContext } from '../context/basic_context';

/**
 * Dual-tone flat geometric icon set matching the Localji brand sheet.
 * Automatically adapts dark-navy strokes to crisp light strokes in dark mode.
 */
const LocaljiIcon = ({
  name,
  size = 20,
  color,
  accentColor,
  inkColor,
  active = true,
  style,
}) => {
  const { theme } = useBasicContext();
  const isDark = theme?.mode === 'dark';
  const defaultInk = isDark ? '#E5E7EB' : '#0F172A';
  const defaultAccent = '#FC8019';

  const ink = inkColor || (color && !active ? color : defaultInk);
  const accent = accentColor || (active && color ? color : defaultAccent);
  const mutedInk = isDark ? '#8E94A4' : '#686B78';
  const stroke = active ? ink : mutedInk;
  const fillAccent = active ? accent : mutedInk;

  const renderPaths = () => {
    switch (name) {
      // Bottom Navigation
      case 'home':
        return (
          <>
            <Path
              d="M3 10.5L12 3.5L21 10.5V20C21 20.55 20.55 21 20 21H4C3.45 21 3 20.55 3 20V10.5Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Path
              d="M9.5 21V14.5C9.5 13.67 10.17 13 11 13H13C13.83 13 14.5 13.67 14.5 14.5V21H9.5Z"
              fill={fillAccent}
            />
          </>
        );
      case 'explore':
        return (
          <>
            <Circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth="2" />
            <Polygon points="15.8,8.2 13.6,13.6 8.2,15.8 10.4,10.4" fill={fillAccent} />
          </>
        );
      case 'saved':
        return (
          <Path
            d="M6 4.5C6 3.67 6.67 3 7.5 3H16.5C17.33 3 18 3.67 18 4.5V21L12 17L6 21V4.5Z"
            fill={active ? fillAccent : 'none'}
            stroke={active ? fillAccent : stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        );
      case 'all':
        return (
          <>
            <Rect x="3.5" y="3.5" width="7" height="7" rx="1.8" stroke={stroke} strokeWidth="2" />
            <Rect x="13.5" y="3.5" width="7" height="7" rx="1.8" fill={fillAccent} />
            <Rect x="3.5" y="13.5" width="7" height="7" rx="1.8" stroke={stroke} strokeWidth="2" />
            <Rect x="13.5" y="13.5" width="7" height="7" rx="1.8" stroke={stroke} strokeWidth="2" />
          </>
        );

      // User & Onboarding
      case 'customer':
      case 'profile':
        return (
          <>
            <Circle cx="12" cy="7.5" r="3.8" stroke={stroke} strokeWidth="2" />
            <Path
              d="M4.5 20C4.5 16.4 7.86 13.8 12 13.8C16.14 13.8 19.5 16.4 19.5 20"
              fill={fillAccent}
              stroke={stroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        );
      case 'business':
      case 'shop':
        return (
          <>
            <Path
              d="M3 9L4.8 4H19.2L21 9C21 10.66 19.66 12 18 12C16.34 12 15 10.66 15 9C15 10.66 13.66 12 12 12C10.34 12 9 10.66 9 9C9 10.66 7.66 12 6 12C4.34 12 3 10.66 3 9Z"
              fill={fillAccent}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <Path
              d="M5 12V20H19V12"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Rect x="9.5" y="14.5" width="5" height="5.5" fill={fillAccent} />
          </>
        );
      case 'signup':
        return (
          <>
            <Circle cx="9.5" cy="7.5" r="3.5" stroke={stroke} strokeWidth="2" />
            <Path
              d="M3.5 19.5C3.5 16.2 6.2 13.8 9.5 13.8C11.4 13.8 13.1 14.6 14.2 15.9"
              stroke={stroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line x1="18" y1="10" x2="18" y2="16" stroke={fillAccent} strokeWidth="2.4" strokeLinecap="round" />
            <Line x1="15" y1="13" x2="21" y2="13" stroke={fillAccent} strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case 'login':
        return (
          <>
            <Path
              d="M14 4H18.5C19.6 4 20.5 4.9 20.5 6V18C20.5 19.1 19.6 20 18.5 20H14"
              stroke={stroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line x1="3.5" y1="12" x2="15" y2="12" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" />
            <Polyline
              points="11.5,8.5 15,12 11.5,15.5"
              stroke={fillAccent}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );
      case 'logout':
        return (
          <>
            <Path
              d="M10 4H5.5C4.4 4 3.5 4.9 3.5 6V18C3.5 19.1 4.4 20 5.5 20H10"
              stroke={stroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line x1="10" y1="12" x2="20.5" y2="12" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" />
            <Polyline
              points="17,8.5 20.5,12 17,15.5"
              stroke={fillAccent}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      // Account & Settings
      case 'settings':
        return (
          <>
            <Path
              d="M12 15.2A3.2 3.2 0 1 0 12 8.8A3.2 3.2 0 1 0 12 15.2Z"
              fill={fillAccent}
            />
            <Path
              d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.84 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.67 0-1.25.4-1.51 1Z"
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </>
        );
      case 'notifications':
        return (
          <>
            <Path
              d="M18 15V10A6 6 0 0 0 6 10V15L4 17.5H20L18 15Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Path d="M10 19.5A2 2 0 0 0 14 19.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="17.5" cy="6" r="3" fill={fillAccent} />
          </>
        );
      case 'help':
        return (
          <>
            <Path
              d="M4 13V12A8 8 0 0 1 20 12V13"
              stroke={stroke}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Rect x="3" y="11.5" width="3.5" height="6" rx="1.5" fill={fillAccent} />
            <Rect x="17.5" y="11.5" width="3.5" height="6" rx="1.5" fill={fillAccent} />
            <Path d="M18 17.5C18 19.5 16 20.5 13 20.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </>
        );

      // Deals & Offers
      case 'offers':
        return (
          <>
            <Path
              d="M12.5 3.5H5.5C4.4 3.5 3.5 4.4 3.5 5.5V12.5L11.5 20.5C12.28 21.28 13.55 21.28 14.33 20.5L20.5 14.33C21.28 13.55 21.28 12.28 20.5 11.5L12.5 3.5Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Circle cx="7.8" cy="7.8" r="1.4" fill={fillAccent} />
            <Line x1="10" y1="15.5" x2="15.5" y2="10" stroke={fillAccent} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'coupons':
        return (
          <>
            <Path
              d="M4 6.5H20V10C18.9 10 18 10.9 18 12C18 13.1 18.9 14 20 14V17.5H4V14C5.1 14 6 13.1 6 12C6 10.9 5.1 10 4 10V6.5Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Line x1="9.5" y1="14.5" x2="14.5" y2="9.5" stroke={fillAccent} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="10" cy="10" r="1.1" fill={fillAccent} />
            <Circle cx="14" cy="14" r="1.1" fill={fillAccent} />
          </>
        );
      case 'deals':
        return (
          <>
            <Circle cx="12" cy="12" r="9" fill={fillAccent} />
            <Line x1="9" y1="15" x2="15" y2="9" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <Circle cx="9.2" cy="9.2" r="1.2" fill="#FFFFFF" />
            <Circle cx="14.8" cy="14.8" r="1.2" fill="#FFFFFF" />
          </>
        );
      case 'hotlist':
        return (
          <Path
            d="M12.5 3C13.5 6.5 16.5 8 16.5 12.5C16.5 16.5 13.8 19.5 12 20.5C8.5 19 6.5 16 6.5 12.5C6.5 9.5 8.5 7 9.5 6C9.5 8.5 11 9.5 11 9.5C11 9.5 11.5 6 12.5 3Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        );
      case 'trending':
        return (
          <Polygon
            points="12,3 14.8,8.8 21,9.7 16.5,14.1 17.6,20.3 12,17.4 6.4,20.3 7.5,14.1 3,9.7 9.2,8.8"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        );

      // Money & Savings
      case 'wallet':
        return (
          <>
            <Rect x="3" y="6" width="17.5" height="13" rx="2.5" stroke={stroke} strokeWidth="2" />
            <Path d="M15 10.5H21V14.5H15C13.9 14.5 13 13.6 13 12.5C13 11.4 13.9 10.5 15 10.5Z" fill={fillAccent} stroke={stroke} strokeWidth="1.8" />
          </>
        );
      case 'savings':
      case 'money_saved':
      case 'total_savings':
        return (
          <>
            <Path d="M4 18.5L10 12.5L14 15.5L20 8.5" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <Polyline points="16,8.5 20,8.5 20,12.5" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <Rect x="4.5" y="16.5" width="3" height="4" rx="0.8" fill={stroke} />
            <Rect x="10.5" y="14.5" width="3" height="6" rx="0.8" fill={fillAccent} />
            <Rect x="16.5" y="12.5" width="3" height="8" rx="0.8" fill={stroke} />
          </>
        );
      case 'redemptions':
        return (
          <>
            <Path d="M5 4H17V20L14 18.2L11 20L8 18.2L5 20V4Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
            <Circle cx="17.5" cy="16.5" r="3.8" fill={fillAccent} />
            <Polyline points="15.8,16.5 17,17.7 19.3,15.3" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'verified':
        return (
          <>
            <Path
              d="M12 3L4.5 6.2V11.5C4.5 16.2 7.7 19.9 12 21.2C16.3 19.9 19.5 16.2 19.5 11.5V6.2L12 3Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Polyline
              points="9,12 11.2,14.2 15.2,10"
              stroke={fillAccent}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );

      // Actions
      case 'search':
        return (
          <>
            <Circle cx="10.5" cy="10.5" r="6.5" stroke={stroke} strokeWidth="2.1" />
            <Line x1="15.5" y1="15.5" x2="20.5" y2="20.5" stroke={fillAccent} strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case 'filter':
        return (
          <>
            <Line x1="4" y1="7" x2="20" y2="7" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="9" cy="7" r="2.2" fill={fillAccent} />
            <Line x1="4" y1="12" x2="20" y2="12" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="15" cy="12" r="2.2" fill={fillAccent} />
            <Line x1="4" y1="17" x2="20" y2="17" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <Circle cx="10" cy="17" r="2.2" fill={fillAccent} />
          </>
        );
      case 'sort':
        return (
          <>
            <Line x1="8" y1="5" x2="8" y2="19" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <Polyline points="4.8,8.2 8,5 11.2,8.2" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <Line x1="16" y1="5" x2="16" y2="19" stroke={fillAccent} strokeWidth="2" strokeLinecap="round" />
            <Polyline points="12.8,15.8 16,19 19.2,15.8" stroke={fillAccent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'location':
        return (
          <>
            <Path
              d="M12 21C12 21 18.5 15.2 18.5 10A6.5 6.5 0 0 0 5.5 10C5.5 15.2 12 21 12 21Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Circle cx="12" cy="10" r="2.6" fill={fillAccent} />
          </>
        );
      case 'save':
        return (
          <Path
            d="M12 20.5C12 20.5 4 15.2 4 9.2C4 6.5 6.1 4.5 8.6 4.5C10.1 4.5 11.3 5.2 12 6.3C12.7 5.2 13.9 4.5 15.4 4.5C17.9 4.5 20 6.5 20 9.2C20 15.2 12 20.5 12 20.5Z"
            fill={active ? fillAccent : 'none'}
            stroke={active ? fillAccent : stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        );
      case 'share':
        return (
          <>
            <Line x1="8.5" y1="10.8" x2="15.5" y2="6.8" stroke={stroke} strokeWidth="2" />
            <Line x1="8.5" y1="13.2" x2="15.5" y2="17.2" stroke={stroke} strokeWidth="2" />
            <Circle cx="6" cy="12" r="2.6" fill={fillAccent} />
            <Circle cx="17.5" cy="6" r="2.5" stroke={stroke} strokeWidth="2" />
            <Circle cx="17.5" cy="18" r="2.5" stroke={stroke} strokeWidth="2" />
          </>
        );

      // Store & Directions
      case 'call':
        return (
          <Path
            d="M6.6 10.8C8.06 13.66 10.34 15.94 13.2 17.4L15.4 15.2C15.68 14.92 16.08 14.84 16.42 14.95C17.54 15.32 18.75 15.52 20 15.52C20.55 15.52 21 15.97 21 16.52V20C21 20.55 20.55 21 20 21C10.61 21 3 13.39 3 4C3 3.45 3.45 3 4 3H7.5C8.05 3 8.5 3.45 8.5 4C8.5 5.25 8.7 6.46 9.07 7.58C9.18 7.92 9.1 8.32 8.82 8.6L6.6 10.8Z"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'directions':
        return (
          <Polygon
            points="20.5,3.5 3.5,11 10.5,13.5 13,20.5"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        );

      // Utilities
      case 'qr_code':
        return (
          <>
            <Rect x="3.5" y="3.5" width="7" height="7" rx="1" stroke={stroke} strokeWidth="2" />
            <Rect x="6" y="6" width="2" height="2" fill={fillAccent} />
            <Rect x="13.5" y="3.5" width="7" height="7" rx="1" stroke={stroke} strokeWidth="2" />
            <Rect x="16" y="6" width="2" height="2" fill={fillAccent} />
            <Rect x="3.5" y="13.5" width="7" height="7" rx="1" stroke={stroke} strokeWidth="2" />
            <Rect x="6" y="16" width="2" height="2" fill={fillAccent} />
            <Rect x="14" y="14" width="3" height="3" fill={fillAccent} />
            <Rect x="18" y="18" width="2.5" height="2.5" fill={stroke} />
          </>
        );
      case 'scan':
        return (
          <>
            <Path d="M4 8V5.5C4 4.67 4.67 4 5.5 4H8" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" />
            <Path d="M16 4H18.5C19.33 4 20 4.67 20 5.5V8" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" />
            <Path d="M4 16V18.5C4 19.33 4.67 20 5.5 20H8" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" />
            <Path d="M16 20H18.5C19.33 20 20 19.33 20 18.5V16" stroke={fillAccent} strokeWidth="2.2" strokeLinecap="round" />
            <Line x1="6" y1="12" x2="18" y2="12" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'camera':
        return (
          <>
            <Path
              d="M4 8.5C4 7.4 4.9 6.5 6 6.5H8.5L10 4.5H14L15.5 6.5H18C19.1 6.5 20 7.4 20 8.5V18C20 19.1 19.1 20 18 20H6C4.9 20 4 19.1 4 18V8.5Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Circle cx="12" cy="13" r="3.2" fill={fillAccent} />
          </>
        );
      case 'gallery':
        return (
          <>
            <Rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke={stroke} strokeWidth="2" />
            <Circle cx="8.5" cy="9.5" r="1.5" fill={fillAccent} />
            <Path d="M5 17.5L10 12.5L13.5 15.5L16 13L19.5 17.5" fill={fillAccent} />
          </>
        );
      case 'edit':
        return (
          <>
            <Path d="M18 13V19C18 19.8 17.3 20.5 16.5 20.5H5.5C4.7 20.5 4 19.8 4 19V8C4 7.2 4.7 6.5 5.5 6.5H11" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <Path d="M15.5 3.5L20.5 8.5L12.5 16.5H7.5V11.5L15.5 3.5Z" fill={fillAccent} />
          </>
        );

      // Main Categories
      case 'fashion':
        return (
          <>
            <Path d="M4 9.5H12.5L13.5 20.5H3L4 9.5Z" fill={stroke} />
            <Path d="M6.2 9.5V7.5C6.2 6.1 7.2 5 8.5 5C9.8 5 10.8 6.1 10.8 7.5V9.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <Path d="M11 8.5L13.5 7H17.5L21 9.5L19.2 12.2L17.5 11.2V20.5H11.5V11.2L9.8 12.2L8.5 9.8L11 8.5Z" fill={fillAccent} />
          </>
        );
      case 'jewellery':
        return (
          <>
            <Polygon points="6,4.5 18,4.5 21.5,9.5 12,20.5 2.5,9.5" fill={fillAccent} />
            <Polygon points="6,4.5 12,9.5 2.5,9.5" fill={stroke} />
            <Polygon points="18,4.5 21.5,9.5 12,9.5" fill={stroke} />
            <Polygon points="8.5,9.5 15.5,9.5 12,20.5" fill={stroke} />
          </>
        );
      case 'furniture':
        return (
          <>
            <Path d="M5 10.5V7.5C5 6.4 5.9 5.5 7 5.5H17C18.1 5.5 19 6.4 19 7.5V10.5" fill={fillAccent} />
            <Path d="M3.5 11C3.5 10.2 4.2 9.5 5 9.5C5.8 9.5 6.5 10.2 6.5 11V14H17.5V11C17.5 10.2 18.2 9.5 19 9.5C19.8 9.5 20.5 10.2 20.5 11V16.5C20.5 17.3 19.8 18 19 18H5C4.2 18 3.5 17.3 3.5 16.5V11Z" fill={stroke} />
            <Line x1="6" y1="18" x2="6" y2="20" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <Line x1="18" y1="18" x2="18" y2="20" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'electronics':
        return (
          <>
            <Path d="M5 14V12A7 7 0 0 1 19 12V14" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
            <Rect x="3.5" y="12.5" width="3.8" height="7" rx="1.9" fill={fillAccent} stroke={stroke} strokeWidth="1.4" />
            <Rect x="16.7" y="12.5" width="3.8" height="7" rx="1.9" fill={fillAccent} stroke={stroke} strokeWidth="1.4" />
          </>
        );
      case 'restaurants':
        return (
          <>
            <Path d="M14.5 7.5H20.5L19.3 20H15.7L14.5 7.5Z" fill={fillAccent} />
            <Line x1="17.5" y1="7.5" x2="19.5" y2="3.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <Path d="M3.5 13C3.5 10.5 5.8 9 8.5 9C11.2 9 13.5 10.5 13.5 13H3.5Z" fill={fillAccent} />
            <Rect x="3" y="14.2" width="11" height="2" rx="1" fill={stroke} />
            <Path d="M3.5 17.2H13.5V18.5C13.5 19.3 12.8 20 12 20H5C4.2 20 3.5 19.3 3.5 18.5V17.2Z" fill={fillAccent} />
          </>
        );
      case 'beauty':
        return (
          <>
            <Path d="M12 4.5C14 8 14.8 11.5 12 16.5C9.2 11.5 10 8 12 4.5Z" fill={fillAccent} />
            <Path d="M5.5 7.5C8.5 8.5 10.8 11.2 11.5 16.5C7.5 15 5.8 11.5 5.5 7.5Z" fill={stroke} />
            <Path d="M18.5 7.5C15.5 8.5 13.2 11.2 12.5 16.5C16.5 15 18.2 11.5 18.5 7.5Z" fill={stroke} />
            <Path d="M3.5 13.5C6.5 13.2 9.2 14.5 11.5 17.5C7.8 18.2 4.8 16.5 3.5 13.5Z" fill={fillAccent} />
            <Path d="M20.5 13.5C17.5 13.2 14.8 14.5 12.5 17.5C16.2 18.2 19.2 16.5 20.5 13.5Z" fill={fillAccent} />
          </>
        );
      case 'fitness':
        return (
          <>
            <Line x1="6.5" y1="12" x2="17.5" y2="12" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
            <Rect x="3" y="8.5" width="2.8" height="7" rx="1.2" fill={fillAccent} />
            <Rect x="6" y="7" width="2.8" height="10" rx="1.2" fill={stroke} />
            <Rect x="15.2" y="7" width="2.8" height="10" rx="1.2" fill={stroke} />
            <Rect x="18.2" y="8.5" width="2.8" height="7" rx="1.2" fill={fillAccent} />
          </>
        );
      case 'hotels':
        return (
          <>
            <Path d="M4 7.5C4 6.7 4.7 6 5.5 6H18.5C19.3 6 20 6.7 20 7.5V12.5H4V7.5Z" fill={stroke} />
            <Rect x="5.8" y="8.5" width="5.2" height="3.2" rx="1" fill={fillAccent} />
            <Rect x="13" y="8.5" width="5.2" height="3.2" rx="1" fill={fillAccent} />
            <Rect x="3" y="12.5" width="18" height="5" rx="1.5" fill={fillAccent} />
            <Line x1="5" y1="17.5" x2="5" y2="19.8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
            <Line x1="19" y1="17.5" x2="19" y2="19.8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          </>
        );

      // Status & Feedback
      case 'success':
        return (
          <>
            <Circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth="2" />
            <Polyline points="8.5,12.2 11,14.7 16,9.5" stroke={fillAccent} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'error':
        return (
          <>
            <Circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth="2" />
            <Line x1="9" y1="9" x2="15" y2="15" stroke={fillAccent} strokeWidth="2.3" strokeLinecap="round" />
            <Line x1="15" y1="9" x2="9" y2="15" stroke={fillAccent} strokeWidth="2.3" strokeLinecap="round" />
          </>
        );
      case 'warning':
        return (
          <>
            <Circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth="2" />
            <Line x1="12" y1="7.5" x2="12" y2="13" stroke={fillAccent} strokeWidth="2.4" strokeLinecap="round" />
            <Circle cx="12" cy="16.2" r="1.2" fill={fillAccent} />
          </>
        );
      case 'info':
        return (
          <>
            <Circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth="2" />
            <Circle cx="12" cy="8" r="1.2" fill={fillAccent} />
            <Line x1="12" y1="11.2" x2="12" y2="16.5" stroke={fillAccent} strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case 'rate':
        return (
          <Polygon
            points="12,3 14.8,8.8 21,9.7 16.5,14.1 17.6,20.3 12,17.4 6.4,20.3 7.5,14.1 3,9.7 9.2,8.8"
            fill={fillAccent}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        );
      case 'feedback':
      default:
        return (
          <>
            <Path
              d="M4 5.5H20V16.5H8.5L4 20.5V5.5Z"
              stroke={stroke}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <Circle cx="9" cy="11" r="1.2" fill={fillAccent} />
            <Circle cx="12" cy="11" r="1.2" fill={fillAccent} />
            <Circle cx="15" cy="11" r="1.2" fill={fillAccent} />
          </>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      {renderPaths()}
    </Svg>
  );
};

const CATEGORY_ICON_MAP = {
  fashion: 'fashion',
  'fashion & retail': 'fashion',
  jewellery: 'jewellery',
  jewelry: 'jewellery',
  groceries: 'jewellery',
  furniture: 'furniture',
  entertainment: 'furniture',
  electronics: 'electronics',
  restaurants: 'restaurants',
  'food & dining': 'restaurants',
  beauty: 'beauty',
  'salon & spa': 'beauty',
  fitness: 'fitness',
  'fitness & gym': 'fitness',
  hotels: 'hotels',
  'cafes & bakery': 'hotels',
  'cafe & bakery': 'hotels',
};

export const getCategorySvgIconName = categoryName => {
  if (!categoryName) return 'offers';
  const key = String(categoryName).trim().toLowerCase();
  return CATEGORY_ICON_MAP[key] || 'offers';
};

export default LocaljiIcon;
