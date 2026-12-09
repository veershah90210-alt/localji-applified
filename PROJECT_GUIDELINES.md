# 📘 PROJECT_GUIDELINES.md — Unified Project Architecture, Coding Standards & AI Rules

> **Single Source of Truth for Developers & AI Assistants**
> This file contains the complete architecture, folder conventions, Context-Reducer state management patterns, API integration standards, UI design tokens, and strict AI coding rules for this React Native codebase.
> 
> **Instructions for AI Assistant:** When generating or modifying any code in this project, you **MUST** strictly follow the architecture, conventions, and guardrails documented below. Do not invent alternate patterns or libraries.

---

## 📑 Table of Contents
1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Folder Structure](#3-folder-structure)
4. [App.js Root Architecture](#4-appjs-root-architecture)
5. [Component Structure](#5-component-structure)
6. [Screen Structure](#6-screen-structure)
7. [API Structure & Endpoints](#7-api-structure--endpoints)
8. [API Calling & FormData Pattern](#8-api-calling--formdata-pattern)
9. [State Management Architecture](#9-state-management-architecture)
10. [Context & Reducer Structure](#10-context--reducer-structure)
11. [Utility Functions & Android Permissions](#11-utility-functions--android-permissions)
12. [Common UI Components](#12-common-ui-components)
13. [Navigation & Routing Flow](#13-navigation--routing-flow)
14. [Form Handling & Multi-Image Uploads](#14-form-handling--multi-image-uploads)
15. [Validation Rules](#15-validation-rules)
16. [Error Handling & Token Expiry](#16-error-handling--token-expiry)
17. [Loading & State Indicators](#17-loading--state-indicators)
18. [Authentication & Session Storage](#18-authentication--session-storage)
19. [Storage Management (AsyncStorage)](#19-storage-management-asyncstorage)
20. [Naming Conventions](#20-naming-conventions)
21. [File & Directory Naming Conventions](#21-file--directory-naming-conventions)
22. [CSS, Gradient & Styling Patterns](#22-css-gradient--styling-patterns)
23. [Import Ordering](#23-import-ordering)
24. [Code Formatting Guidelines](#24-code-formatting-guidelines)
25. [Workflow: Creating a New Screen](#25-workflow-creating-a-new-screen)
26. [Workflow: Adding a New API & Context Action](#26-workflow-adding-a-new-api--context-action)
27. [Workflow: Modifying Existing Code](#27-workflow-modifying-existing-code)
28. [Rules AI MUST Follow](#28-rules-ai-must-follow)
29. [Rules AI MUST NOT Follow](#29-rules-ai-must-not-follow)
30. [Complete End-to-End Implementation Templates](#30-complete-end-to-end-implementation-templates)

---

## 1. Project Overview
- **Type:** React Native Mobile Application (Android & iOS).
- **Domain:** Business ERP / Inventory, Order Management & Customer Verification.
- **Core Capabilities:**
  - Token-based Authentication & Session Persistence (`AsyncStorage`).
  - Full CRUD for business entities (Add, View, Edit, Delete, Status Toggle).
  - Dynamic multi-image picking (Camera/Gallery) & KYC document attachment arrays.
  - In-app HTML-to-PDF report compilation, wireless printing (`react-native-print`), and sharing (`react-native-share`).
  - Real-time network reachability detection & custom offline modal (`@react-native-community/netinfo`).
  - Remote in-app version checker with Play Store / App Store redirection (`react-native-device-info`).

---

## 2. Technology Stack
- **Core:** React Native CLI (`>= 0.70`, React `19.x`)
- **Navigation:** `@react-navigation/native` (v7), `@react-navigation/native-stack` (v7), `@react-navigation/bottom-tabs` (v7)
- **UI Frameworks & Visuals:**
  - `react-native-paper` (Provider, ActivityIndicator, Paper UI)
  - `react-native-linear-gradient` (Luxury dark & gold gradient themes)
  - `react-native-vector-icons` (Ionicons, MaterialCommunityIcons, Entypo)
  - `react-native-element-dropdown` (Searchable dropdowns)
  - `react-native-swiper` (Multi-photo swipe carousel)
  - `react-native-safe-area-context` (`SafeAreaView`)
- **Notifications & Alerts:**
  - `@sokunsamnang/react-native-alert-notification` (`AlertNotificationRoot`, `Toast`, `ALERT_TYPE`)
  - `react-native-simple-toast`
- **Network & Storage:**
  - `axios` (REST API client)
  - `@react-native-async-storage/async-storage` (Local persistent storage)
  - `@react-native-community/netinfo` (Network listener)
- **Device & Media Hardware:**
  - `react-native-device-info` (Device metadata and app versioning)
  - `react-native-image-picker` (`launchCamera`, `launchImageLibrary`)
  - `react-native-fs`, `react-native-html-to-pdf`, `react-native-print`, `react-native-share`

---

## 3. Folder Structure

```text
Root/
├── App.js                      # Root component: Providers, NetInfo listener, App Update modal
├── index.js                    # React Native app entry point
├── package.json
├── PROJECT_GUIDELINES.md       # 👈 Single master guideline & AI prompt file
└── src/
    ├── assets/
    │   ├── fonts/              # Custom typography / font files (.ttf, .otf)
    │   └── images/             # Static images (logo.png, nonetwork.png, etc.)
    │
    ├── Component/              # Reusable standalone UI & Card components
    │   ├── Loader.js           # Animated sequential text loader
    │   ├── CustomButton.js     # Shared buttons
    │   ├── CustomHeader.js     # Shared screen headers
    │   ├── CustomInput.js      # Input wrappers with focused states
    │   └── <Feature>Card.js    # Dedicated Render Item Card component for FlatList
    │
    ├── context/                # Global React Context providers & API dispatchers
    │   ├── login_context.js    # Auth & session persistence
    │   ├── basic_context.js    # Master list data (dropdown values, document categories)
    │   └── <feature>_context.js# Domain entity state (e.g. form_context.js, sale_order_context.js)
    │
    ├── reducer/                # Pure Reducer functions handling state changes
    │   ├── login_reducer.js
    │   ├── basic_reducer.js
    │   └── <feature>_reducer.js
    │
    ├── Navigation.js           # Native Stack Navigator configuration
    │
    ├── Screens/                # Application Screens
    │   ├── SplashScreen.js     # Animated splash & AsyncStorage session check
    │   ├── LoginScreen.js      # Luxury dark & gold styled login screen
    │   ├── MainTab.js          # Bottom Tab Navigator (Home, Profile, etc.)
    │   ├── HomeScreen.js       # Main Dashboard / Inventory listing
    │   ├── ProfileScreen.js    # User Profile, Privacy Policy, Logout Modal, Delete Account
    │   │
    │   └── <FeatureModule>/    # ⚠️ ALWAYS create a feature folder first for new modules!
    │       ├── Add<Feature>.js # (e.g., src/Screens/SaleOrder/AddSaleOrder.js)
    │       ├── View<Feature>.js# (e.g., src/Screens/SaleOrder/ViewSaleOrder.js)
    │       └── <Feature>List.js# (e.g., src/Screens/SaleOrder/SaleOrderList.js)
    │
    └── Utils/                  # Global utilities, tokens, constants & helpers
        ├── baseUrl.js          # BASE_URL, ACCEPT_HEADER, and API endpoints
        ├── actions.js          # Action type string constants (BEGIN, SUCCESS, ERROR)
        ├── colors.js           # Centralized color palette
        ├── metrics.js          # Dimensions, margins, icon/image sizes, responsive tokens
        ├── Dimensions.js       # Fast windowWidth, windowHeight exports
        └── permissions.js      # Android runtime permissions (Camera, Storage, Media)
```

---

## 4. App.js Root Architecture

`App.js` **must** wrap the application in the following hierarchical order:
1. `<PaperProvider>`
2. `<AlertNotificationRoot>`
3. Context Providers (`<Loginprovider>`, `<Basicprovider>`, `<FeatureProvider>`, ...)
4. `<SafeAreaView style={styles.container} edges={['bottom']}>`
5. `<Navigation />`
6. Global `<Modal>` for **No Internet Connection** (using `@react-native-community/netinfo`)
7. Global `<Modal>` for **Force App Update** (comparing `DeviceInfo.getVersion()` with server response)

---

## 5. Component Structure
- **Pure & Functional:** Write all components as functional components with hooks (`useState`, `useEffect`, `useCallback`, `useRef`).
- **Modularity:** Single responsibility per component.
- **FlatList Item Cards:** **NEVER** write massive inline JSX views inside `renderItem={({ item }) => <View>...</View>}` in screen files. Always create a dedicated component in `src/Component/<Feature>Card.js`.

---

## 6. Screen Structure
Every screen follows this layout skeleton:
1. `<LinearGradient colors={['#1a1a1a', '#2d2d2d', '#1a1a1a']} style={styles.container}>`
2. `<StatusBar backgroundColor="#1a1a1a" barStyle="light-content" />`
3. Screen Header / Navigation Bar.
4. Search bar & Filter Pills (if a listing screen).
5. State-driven body:
   - If loading: `<Loader />`
   - If list: `<FlatList data={filteredData} renderItem={({ item }) => <ItemCard item={item} ... />} refreshControl={<RefreshControl onRefresh={...} colors={['#D4A574']} tintColor="#D4A574" />} ListEmptyComponent={...} />`
   - If form: `<KeyboardAvoidingView><ScrollView keyboardShouldPersistTaps="handled">...</ScrollView></KeyboardAvoidingView>`
6. Action Modals (Confirmation, Delete, Status change, Preview).

---

## 7. API Structure & Endpoints
All API endpoints must be centralized in `src/Utils/baseUrl.js`:
```javascript
export const BASE_URL = 'https://erp.applified.co.in/your_project/public/api/v1/';
export const ACCEPT_HEADER = 'application/x.your_project.v1+json';

export const login_check_url = BASE_URL + 'login';
export const get_version_url = BASE_URL + 'get-version';
export const get_sale_order_url = BASE_URL + 'get-sale-order';
export const add_sale_order_url = BASE_URL + 'add-sale-order';
export const update_sale_order_url = BASE_URL + 'update-sale-order';
export const delete_sale_order_url = BASE_URL + 'delete-sale-order';
export const delete_user_url = BASE_URL + 'delete-user';
```

---

## 8. API Calling & FormData Pattern
- **Library:** `axios`
- **Authentication Header:** Retrieve token from `AsyncStorage.getItem('token')` and send `Authorization: 'Bearer ' + Token`.
- **Token Expiration:** Check `res.data?.status === 'Token is Expired'`. If true, call `setLogout(props)`.
- **Multipart / FormData Uploads:** For forms with images, use `FormData` with indexed keys:
  - `images[0] = { uri, name, type }`
  - `document_image[docIndex][imgIndex] = { uri, name, type }`
  - `edit_document_image[docId][imgIndex] = { uri, name, type }`

---

## 9. State Management Architecture
- Built on native React **Context API + `useReducer` + Action Constants**.
- No Redux Toolkit, MobX, or Zustand unless explicitly requested.
- State is partitioned by domain (`LoginContext`, `BasicContext`, `<Feature>Context`).

---

## 10. Context & Reducer Structure
- **Actions (`src/Utils/actions.js`):** Action string constants following `<ACTION>_BEGIN`, `<ACTION>_SUCCESS`, `<ACTION>_ERROR`.
- **Reducer (`src/reducer/<feature>_reducer.js`):** Pure function handling loading states and updating state arrays.
- **Context (`src/context/<feature>_context.js`):** Handles API requests, dispatches actions, shows toasts, and exports custom hook `use<Feature>Context()`.

---

## 11. Utility Functions & Android Permissions
- **`src/Utils/colors.js`:** Centralized theme palette.
- **`src/Utils/metrics.js`:** Screen dimensions, responsive paddings, standard icon sizes.
- **`src/Utils/Dimensions.js`:** Quick access to `windowWidth` and `windowHeight`.
- **`src/Utils/permissions.js`:** Handles Android 13+ (`READ_MEDIA_IMAGES`) and older versions (`READ_EXTERNAL_STORAGE` and `CAMERA`).

---

## 12. Common UI Components
- **`src/Component/Loader.js`:** Animated sequential letter loading indicator.
- **`src/Component/<Feature>Card.js`:** Reusable cards for list items.
- **Empty State Component:** Reusable empty view with icon and text when list is empty.

---

## 13. Navigation & Routing Flow
- **Navigation Type:** React Navigation v7 Native Stack + Bottom Tabs.
- **Stack (`src/Navigation.js`):** `screenOptions={{ headerShown: false }}`, `initialRouteName="SplashScreen"`.
- **Transitions:**
  - After Splash / Login: `props.navigation.replace('MainTab')`
  - On Logout: `props.navigation.reset({ routes: [{ name: 'SplashScreen' }] })`
  - Navigate: `props.navigation.navigate('AddFeature', { item: data })`
  - Go Back: `props.navigation.goBack()`

---

## 14. Form Handling & Multi-Image Uploads
- Controlled inputs with `useState`.
- Visual focus state (`isFocused`) highlighted with `#D4A574`.
- Image picking with `launchCamera` and `launchImageLibrary` (`mediaType: 'photo'`, `quality: 0.8`).
- Wrapped in `<KeyboardAvoidingView>` and `<ScrollView keyboardShouldPersistTaps="handled">`.

---

## 15. Validation Rules
- Validate required fields, emails (regex), and mobile numbers (10 digits) **before** dispatching any API call.
- Show warning toasts: `Toast.show({ type: ALERT_TYPE.WARNING, title: 'Incomplete Information', textBody: '...' })`.

---

## 16. Error Handling & Token Expiry
- Catch blocks with `console.log` for debugging.
- Always dispatch `*_ERROR` on failure to reset loading spinners.
- Show danger toasts: `Toast.show({ type: ALERT_TYPE.DANGER, title: 'Error', textBody: res.data?.message || 'Failed' })`.
- Auto-logout on `res.data?.status === 'Token is Expired'`.

---

## 17. Loading & State Indicators
- Explicit boolean loading flags (`list_loading`, `add_loading`, `delete_loading`).
- Show `<Loader />` during full-screen data loading.
- Show `<ActivityIndicator size="small" color="#fff" />` inside action buttons while saving/deleting.

---

## 18. Authentication & Session Storage
- Store session keys in `AsyncStorage`:
  - `'token'`: Bearer auth string.
  - `'user_info'`: JSON stringified user object.
  - `'islogin'`: String `'true'` or `'false'`.
- `SplashScreen.js` inspects `islogin === 'true'` on startup.

---

## 19. Storage Management (AsyncStorage)
- Use `@react-native-async-storage/async-storage`.
- Serialize objects with `JSON.stringify()` and deserialize with `JSON.parse()`.

---

## 20. Naming Conventions
- **Components & Screens:** PascalCase (e.g. `HomeScreen`, `AddSaleOrder`, `SaleOrderCard`).
- **Context & Hooks:** PascalCase Provider (`SaleOrderProvider`), camelCase custom hook (`useSaleOrderContext`).
- **Reducer & Context Files:** snake_case (e.g. `sale_order_context.js`, `sale_order_reducer.js`).
- **Functions & Variables:** camelCase (e.g. `handleSave`, `validateForm`).
- **Action Constants:** UPPER_SNAKE_CASE (e.g. `GET_SALE_ORDER_BEGIN`, `GET_SALE_ORDER_SUCCESS`).
- **API URL Constants:** snake_case ending with `_url` (e.g. `get_sale_order_url`).

---

## 21. File & Directory Naming Conventions
- **Feature Subfolder:** `src/Screens/<FeatureName>/` (e.g. `src/Screens/SaleOrder/`).
- **Screens:** `src/Screens/<FeatureName>/<Action><Feature>.js` (e.g. `AddSaleOrder.js`, `ViewSaleOrder.js`, `SaleOrderList.js`).
- **Cards:** `src/Component/<Feature>Card.js`.
- **Assets:** `src/assets/images/` and `src/assets/fonts/`.

---

## 22. CSS, Gradient & Styling Patterns
- Use `StyleSheet.create({ ... })` exclusively.
- Central palette from `src/Utils/colors.js`:
  - Main dark background: `#1a1a1a`, `#2d2d2d`
  - Brand Gold Accent: `#D4A574`
  - Success: `#27AE60` | Danger: `#FF6B6B` / `#E74C3C`
  - Text White: `#FFFFFF` | Text Muted: `#999999`
- Background Gradient: `<LinearGradient colors={['#1a1a1a', '#2d2d2d', '#1a1a1a']}>`.
- Responsive units: `metrics.WIDTH`, `metrics.HEIGHT`, `metrics.marginHorizontal`.

---

## 23. Import Ordering
1. React & React Native core
2. Third-party UI, Navigation & Icons
3. Notification & Alert libraries (`@sokunsamnang/react-native-alert-notification`)
4. Context Hooks
5. Custom Components & Cards
6. Utils, Colors, Metrics, Actions, BaseUrls

---

## 24. Code Formatting Guidelines
- Indentation: 2 spaces.
- Quotes: Single quotes `'example'`.
- Semicolons: Required.
- Cleanliness: Remove unused imports and dead code.

---

## 25. Workflow: Creating a New Screen
1. Create feature folder in `src/Screens/<FeatureFolder>/`.
2. Create screen file `src/Screens/<FeatureFolder>/<ScreenName>.js`.
3. If listing screen, create card component in `src/Component/<Feature>Card.js`.
4. Register screen in `src/Navigation.js` (or `src/Screens/MainTab.js`).
5. Connect Context hook (`use<Feature>Context()`).
6. Implement `useFocusEffect` to fetch list on focus.

---

## 26. Workflow: Adding a New API & Context Action
1. Add endpoint constant in `src/Utils/baseUrl.js`.
2. Add action types in `src/Utils/actions.js` (`BEGIN`, `SUCCESS`, `ERROR`).
3. Add reducer cases in `src/reducer/<feature>_reducer.js`.
4. Add async function in `src/context/<feature>_context.js` with token and expired check.
5. If new context, wrap Provider inside `App.js`.

---

## 27. Workflow: Modifying Existing Code
1. Inspect existing context, reducer, and screen files first.
2. Preserve existing logic and coding patterns.
3. Reuse existing color tokens, metrics, and components.
4. Ensure permissions and token expiration checks remain intact.

---

## 28. Rules AI MUST Follow

- [x] **MUST follow the Context + Reducer state management pattern.**
- [x] **MUST place all files in their designated directories** (`src/assets/fonts/`, `src/assets/images/`, `src/Component/`, `src/context/`, `src/reducer/`, `src/Screens/<FeatureFolder>/`, `src/Utils/`).
- [x] **MUST create a feature subfolder in `src/Screens/<FeatureFolder>/` first** before creating any feature screens.
- [x] **MUST create a separate Card / Render Item Component in `src/Component/`** whenever using `FlatList`.
- [x] **MUST import all endpoints from `src/Utils/baseUrl.js`** and all action types from `src/Utils/actions.js`.
- [x] **MUST handle Token Expiration** (`res.data?.status === 'Token is Expired'` -> `setLogout(props)`) in all authenticated context functions.
- [x] **MUST check and request Android runtime permissions** (`requestCameraPermission`, `requestStoragePermission`) before accessing camera or gallery.
- [x] **MUST use `LinearGradient` `['#1a1a1a', '#2d2d2d', '#1a1a1a']` and Gold accent `#D4A574`** for UI consistency.
- [x] **MUST use `metrics.WIDTH` and `metrics.HEIGHT`** for responsive sizing.
- [x] **MUST reuse existing components and utility functions** before writing new ones.

---

## 29. Rules AI MUST NOT Follow

- [ ] **MUST NOT invent, hardcode, or inject fake dummy data** when an API fails or is missing. Always handle empty states via `ListEmptyComponent` and real API responses.
- [ ] **MUST NOT write large inline JSX trees directly inside `renderItem={({ item }) => <View>...</View>}`**.
- [ ] **MUST NOT install or introduce new third-party libraries** unless explicitly asked.
- [ ] **MUST NOT dump feature screens directly into the root `src/Screens/` folder**.
- [ ] **MUST NOT hardcode API URLs or action strings directly inside components or context files**.
- [ ] **MUST NOT create alternate state management patterns** (e.g., Redux, MobX, Zustand).
- [ ] **MUST NOT alter, move, or rename existing working files** unnecessarily.
- [ ] **MUST NOT remove existing comments or unrelated working logic**.

---

## 30. Complete End-to-End Implementation Templates

### A. Root Application Template (`App.js`)
```javascript
import React, { useEffect, useState } from 'react';
import { View, Text, Modal, Image, StyleSheet, Dimensions, Platform, Linking, TouchableOpacity } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import Navigation from './src/Navigation';
import { Provider as PaperProvider } from 'react-native-paper';
import { AlertNotificationRoot } from '@sokunsamnang/react-native-alert-notification';
import { SafeAreaView } from 'react-native-safe-area-context';
import colors from './src/Utils/colors';
import DeviceInfo from 'react-native-device-info';
import axios from 'axios';
import { ACCEPT_HEADER, get_version_url } from './src/Utils/baseUrl';

// Context Providers
import { Loginprovider } from './src/context/login_context';
import { Basicprovider } from './src/context/basic_context';
import { Formprovider } from './src/context/form_context';

const { width } = Dimensions.get('window');

function App() {
  const [isConnected, setIsConnected] = useState(true);
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected ?? true);
    });
    checkForUpdate();
    return () => unsubscribe();
  }, []);

  const checkForUpdate = () => {
    axios
      .get(get_version_url, { headers: { Accept: ACCEPT_HEADER } })
      .then(res => {
        const c_version = DeviceInfo.getVersion();
        const u_version = Platform.OS === 'ios' ? res.data?.data?.ios_version : res.data?.data?.android_version;
        if (u_version && c_version !== u_version) {
          setShowUpdateModal(true);
        }
      })
      .catch(err => console.log('Version check err:', err));
  };

  const handleUpdatePress = () => {
    setShowUpdateModal(false);
    const storeUrl = Platform.OS === 'ios'
      ? 'https://apps.apple.com/app/your-app-id'
      : 'https://play.google.com/store/apps/details?id=com.yourpackagename';
    Linking.openURL(storeUrl);
  };

  return (
    <PaperProvider>
      <AlertNotificationRoot>
        <Loginprovider>
          <Basicprovider>
            <Formprovider>
              <SafeAreaView style={styles.container} edges={['bottom']}>
                <Navigation />

                {/* Offline Modal */}
                <Modal visible={!isConnected} transparent animationType="fade">
                  <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                      <Image source={require('./src/assets/images/nonetwork.png')} style={styles.noNetImg} />
                      <Text style={styles.modalTitle}>No Internet</Text>
                      <Text style={styles.modalSub}>You are offline. Please check your connection.</Text>
                    </View>
                  </View>
                </Modal>

                {/* App Update Modal */}
                <Modal visible={showUpdateModal} transparent animationType="none" statusBarTranslucent>
                  <View style={styles.modalOverlay}>
                    <View style={styles.updateCard}>
                      <View style={styles.updateHeader}>
                        <Text style={styles.updateTitle}>Update Available!</Text>
                        <Text style={styles.updateVer}>Version {DeviceInfo.getVersion()}</Text>
                      </View>
                      <View style={styles.updateBody}>
                        <Text style={styles.updateMsg}>A new version of the app is available. Please update to continue.</Text>
                        <TouchableOpacity style={styles.updateBtn} onPress={handleUpdatePress}>
                          <Text style={styles.updateBtnText}>Update Now</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </Modal>
              </SafeAreaView>
            </Formprovider>
          </Basicprovider>
        </Loginprovider>
      </AlertNotificationRoot>
    </PaperProvider>
  );
}

export default App;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '80%', backgroundColor: '#fff', borderRadius: 12, padding: 20, alignItems: 'center' },
  noNetImg: { width: 90, height: 90, marginBottom: 15, resizeMode: 'contain' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  modalSub: { fontSize: 14, color: '#666', textAlign: 'center' },
  updateCard: { width: width * 0.88, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' },
  updateHeader: { backgroundColor: colors.themecolor, padding: 20, alignItems: 'center' },
  updateTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  updateVer: { fontSize: 13, color: '#ddd', marginTop: 4 },
  updateBody: { padding: 20, alignItems: 'center' },
  updateMsg: { fontSize: 14, textAlign: 'center', color: '#444', marginBottom: 20 },
  updateBtn: { backgroundColor: colors.themecolor1, paddingVertical: 12, paddingHorizontal: 30, borderRadius: 8 },
  updateBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
```

---

### B. Permissions Helper (`src/Utils/permissions.js`)
```javascript
import { PermissionsAndroid, Platform } from 'react-native';

export const requestCameraPermission = async () => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Camera Permission',
          message: 'This app needs access to your camera to take photos',
          buttonPositive: 'OK',
          buttonNegative: 'Cancel',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  }
  return true;
};

export const requestStoragePermission = async () => {
  if (Platform.OS === 'android') {
    try {
      const permission = Platform.Version >= 33
        ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
        : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;

      const granted = await PermissionsAndroid.request(permission, {
        title: 'Storage Permission',
        message: 'This app needs access to your gallery/photos',
        buttonPositive: 'OK',
        buttonNegative: 'Cancel',
      });
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  }
  return true;
};
```

---

### C. Context + Reducer + Actions Template

#### 1. Actions (`src/Utils/actions.js`)
```javascript
export const GET_SALE_ORDER_BEGIN = 'GET_SALE_ORDER_BEGIN';
export const GET_SALE_ORDER_SUCCESS = 'GET_SALE_ORDER_SUCCESS';
export const GET_SALE_ORDER_ERROR = 'GET_SALE_ORDER_ERROR';

export const ADD_SALE_ORDER_BEGIN = 'ADD_SALE_ORDER_BEGIN';
export const ADD_SALE_ORDER_SUCCESS = 'ADD_SALE_ORDER_SUCCESS';
export const ADD_SALE_ORDER_ERROR = 'ADD_SALE_ORDER_ERROR';

export const DELETE_SALE_ORDER_BEGIN = 'DELETE_SALE_ORDER_BEGIN';
export const DELETE_SALE_ORDER_SUCCESS = 'DELETE_SALE_ORDER_SUCCESS';
export const DELETE_SALE_ORDER_ERROR = 'DELETE_SALE_ORDER_ERROR';
```

#### 2. Reducer (`src/reducer/sale_order_reducer.js`)
```javascript
import {
  GET_SALE_ORDER_BEGIN, GET_SALE_ORDER_SUCCESS, GET_SALE_ORDER_ERROR,
  ADD_SALE_ORDER_BEGIN, ADD_SALE_ORDER_SUCCESS, ADD_SALE_ORDER_ERROR,
  DELETE_SALE_ORDER_BEGIN, DELETE_SALE_ORDER_SUCCESS, DELETE_SALE_ORDER_ERROR,
} from '../Utils/actions';

const sale_order_reducer = (state, action) => {
  switch (action.type) {
    case GET_SALE_ORDER_BEGIN:
      return { ...state, sale_order_loading: true };
    case GET_SALE_ORDER_SUCCESS:
      return { ...state, sale_order_array: action.payload, sale_order_loading: false };
    case GET_SALE_ORDER_ERROR:
      return { ...state, sale_order_array: [], sale_order_loading: false };

    case ADD_SALE_ORDER_BEGIN:
      return { ...state, add_sale_order_loading: true };
    case ADD_SALE_ORDER_SUCCESS:
      return { ...state, add_sale_order_loading: false };
    case ADD_SALE_ORDER_ERROR:
      return { ...state, add_sale_order_loading: false };

    case DELETE_SALE_ORDER_BEGIN:
      return { ...state, delete_sale_order_loading: true };
    case DELETE_SALE_ORDER_SUCCESS:
      return { ...state, delete_sale_order_loading: false };
    case DELETE_SALE_ORDER_ERROR:
      return { ...state, delete_sale_order_loading: false };

    default:
      return { ...state };
  }
};

export default sale_order_reducer;
```

#### 3. Context (`src/context/sale_order_context.js`)
```javascript
import React, { useContext, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { ALERT_TYPE, Toast } from '@sokunsamnang/react-native-alert-notification';
import { useLoginContext } from './login_context';
import sale_order_reducer from '../reducer/sale_order_reducer';
import {
  ACCEPT_HEADER,
  get_sale_order_url,
  add_sale_order_url,
  delete_sale_order_url,
} from '../Utils/baseUrl';
import {
  GET_SALE_ORDER_BEGIN, GET_SALE_ORDER_SUCCESS, GET_SALE_ORDER_ERROR,
  ADD_SALE_ORDER_BEGIN, ADD_SALE_ORDER_SUCCESS, ADD_SALE_ORDER_ERROR,
  DELETE_SALE_ORDER_BEGIN, DELETE_SALE_ORDER_SUCCESS, DELETE_SALE_ORDER_ERROR,
} from '../Utils/actions';

const SaleOrderContext = React.createContext();

const initialState = {
  sale_order_array: [],
  sale_order_loading: false,
  add_sale_order_loading: false,
  delete_sale_order_loading: false,
};

export const SaleOrderProvider = ({ children }) => {
  const [state, dispatch] = useReducer(sale_order_reducer, initialState);
  const { setLogout } = useLoginContext();

  const FetchSaleOrders = async props => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: GET_SALE_ORDER_BEGIN });

    axios
      .get(get_sale_order_url, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      })
      .then(res => {
        if (res.data?.status === 'Token is Expired') {
          setLogout(props);
        } else if (res.data?.status === 'success' || res.data?.success === 1) {
          dispatch({ type: GET_SALE_ORDER_SUCCESS, payload: res.data.data });
        } else {
          dispatch({ type: GET_SALE_ORDER_ERROR });
        }
      })
      .catch(err => {
        console.log('get_sale_order error:', err);
        dispatch({ type: GET_SALE_ORDER_ERROR });
      });
  };

  const AddSaleOrder = async (formData, props) => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: ADD_SALE_ORDER_BEGIN });

    axios
      .post(add_sale_order_url, formData, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      })
      .then(res => {
        if (res.data?.status === 'Token is Expired') {
          setLogout(props);
        } else if (res.data?.success === 1 || res.data?.status === 'success') {
          dispatch({ type: ADD_SALE_ORDER_SUCCESS });
          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: 'Success',
            textBody: res.data.message || 'Created successfully',
          });
          props.navigation.goBack();
        } else {
          dispatch({ type: ADD_SALE_ORDER_ERROR });
          Toast.show({
            type: ALERT_TYPE.DANGER,
            title: 'Error',
            textBody: res.data?.message || 'Failed to create',
          });
        }
      })
      .catch(err => {
        console.log('add_sale_order error:', err);
        dispatch({ type: ADD_SALE_ORDER_ERROR });
      });
  };

  const DeleteSaleOrder = async (formData, props) => {
    const Token = await AsyncStorage.getItem('token');
    dispatch({ type: DELETE_SALE_ORDER_BEGIN });

    axios
      .post(delete_sale_order_url, formData, {
        headers: {
          Accept: ACCEPT_HEADER,
          Authorization: 'Bearer ' + Token,
        },
      })
      .then(res => {
        if (res.data?.status === 'Token is Expired') {
          setLogout(props);
        } else if (res.data?.success === 1 || res.data?.status === 'success') {
          dispatch({ type: DELETE_SALE_ORDER_SUCCESS });
          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: 'Success',
            textBody: res.data.message || 'Deleted successfully',
          });
          FetchSaleOrders(props);
        } else {
          dispatch({ type: DELETE_SALE_ORDER_ERROR });
          Toast.show({
            type: ALERT_TYPE.DANGER,
            title: 'Error',
            textBody: res.data?.message || 'Failed to delete',
          });
        }
      })
      .catch(err => {
        console.log('delete_sale_order error:', err);
        dispatch({ type: DELETE_SALE_ORDER_ERROR });
      });
  };

  return (
    <SaleOrderContext.Provider value={{ ...state, FetchSaleOrders, AddSaleOrder, DeleteSaleOrder }}>
      {children}
    </SaleOrderContext.Provider>
  );
};

export const useSaleOrderContext = () => useContext(SaleOrderContext);
```

---

### D. Dedicated Render Item Card Component (`src/Component/SaleOrderCard.js`)
```javascript
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import colors from '../Utils/colors';

const SaleOrderCard = ({ item, onView, onEdit, onDelete, isSuperAdmin }) => {
  return (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <Image
          source={
            item?.images?.[0]?.image_url
              ? { uri: item.images[0].image_url }
              : require('../assets/images/logo.png')
          }
          style={styles.image}
          resizeMode="cover"
        />
        <View style={styles.details}>
          <Text style={styles.title}>{item?.order_number || 'N/A'}</Text>
          <Text style={styles.subText}>Customer: {item?.customer_name || 'N/A'}</Text>
          <Text style={styles.subText}>Amount: ₹{item?.total_amount || '0'}</Text>
          <Text style={styles.subText}>Date: {item?.created_at || 'N/A'}</Text>
        </View>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity style={[styles.actionBtn, styles.viewBtn]} onPress={() => onView(item)}>
          <Ionicons name="eye-outline" size={18} color="#fff" />
        </TouchableOpacity>

        {isSuperAdmin && (
          <>
            <TouchableOpacity style={[styles.actionBtn, styles.editBtn]} onPress={() => onEdit(item)}>
              <Ionicons name="create-outline" size={18} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => onDelete(item)}>
              <Ionicons name="trash-outline" size={18} color="#fff" />
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

export default SaleOrderCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#2d2d2d',
    marginHorizontal: 20,
    marginTop: 15,
    borderRadius: 15,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 165, 116, 0.3)',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  image: {
    width: 90,
    height: 75,
    borderRadius: 10,
    marginRight: 15,
  },
  details: {
    flex: 1,
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  subText: {
    color: '#D4A574',
    fontSize: 13,
    marginBottom: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(212, 165, 116, 0.2)',
    gap: 10,
  },
  actionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewBtn: { backgroundColor: '#4A90E2' },
  editBtn: { backgroundColor: '#D4A574' },
  deleteBtn: { backgroundColor: '#E74C3C' },
});
```

---

### E. Listing Screen Template (`src/Screens/SaleOrder/SaleOrderList.js`)
```javascript
import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, StatusBar, TextInput, FlatList,
  TouchableOpacity, RefreshControl, Alert
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSaleOrderContext } from '../../context/sale_order_context';
import SaleOrderCard from '../../Component/SaleOrderCard';
import Loader from '../../Component/Loader';
import colors from '../../Utils/colors';

const SaleOrderList = props => {
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [userData, setUserData] = useState(null);

  const {
    FetchSaleOrders,
    sale_order_array,
    sale_order_loading,
    DeleteSaleOrder,
    delete_sale_order_loading,
  } = useSaleOrderContext();

  useFocusEffect(
    useCallback(() => {
      FetchSaleOrders(props);
      loadUserData();
    }, [props])
  );

  const loadUserData = async () => {
    const raw = await AsyncStorage.getItem('user_info');
    if (raw) setUserData(JSON.parse(raw));
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await FetchSaleOrders(props);
    setRefreshing(false);
  }, [props]);

  const filteredOrders = (sale_order_array || []).filter(item => {
    const query = search.toLowerCase();
    return (
      item?.order_number?.toLowerCase().includes(query) ||
      item?.customer_name?.toLowerCase().includes(query)
    );
  });

  const handleAddNew = () => {
    props.navigation.navigate('AddSaleOrder', { item: null });
  };

  const handleView = item => {
    props.navigation.navigate('ViewSaleOrder', { data: item });
  };

  const handleEdit = item => {
    props.navigation.navigate('AddSaleOrder', { item: item });
  };

  const handleDelete = item => {
    Alert.alert('Delete Order', `Are you sure you want to delete ${item?.order_number}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const formData = new FormData();
          formData.append('id', item.id);
          DeleteSaleOrder(formData, props);
        },
      },
    ]);
  };

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="document-text-outline" size={70} color="#D4A574" />
      <Text style={styles.emptyTitle}>
        {search ? 'No Matching Orders' : 'No Sale Orders Yet'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {search ? 'Try adjusting your search criteria' : 'Tap Add button to create a new order'}
      </Text>
    </View>
  );

  return (
    <LinearGradient colors={['#1a1a1a', '#2d2d2d', '#1a1a1a']} style={styles.container}>
      <StatusBar backgroundColor="#1a1a1a" barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Manage Orders</Text>
        <Text style={styles.appName}>SALE ORDERS</Text>
        <View style={styles.divider} />
      </View>

      {/* Search & Add Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#D4A574" />
          <TextInput
            placeholder="Search orders..."
            placeholderTextColor="#aaa"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {userData?.role === 'Super Admin' && (
          <TouchableOpacity style={styles.addButton} onPress={handleAddNew}>
            <Ionicons name="add-circle" size={24} color="#fff" />
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* List Body */}
      {sale_order_loading || delete_sale_order_loading ? (
        <Loader />
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={item => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100, flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#D4A574']}
              tintColor="#D4A574"
            />
          }
          ListEmptyComponent={renderEmptyList}
          renderItem={({ item }) => (
            <SaleOrderCard
              item={item}
              onView={handleView}
              onEdit={handleEdit}
              onDelete={handleDelete}
              isSuperAdmin={userData?.role === 'Super Admin'}
            />
          )}
        />
      )}
    </LinearGradient>
  );
};

export default SaleOrderList;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { alignItems: 'center', marginTop: 35 },
  title: { color: '#D4A574', fontSize: 14, letterSpacing: 2, textTransform: 'uppercase' },
  appName: { color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: 2, marginTop: 4 },
  divider: { width: 60, height: 3, backgroundColor: '#D4A574', marginVertical: 12, borderRadius: 2 },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 15 },
  searchContainer: {
    flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#2d2d2d',
    borderRadius: 25, paddingHorizontal: 15, borderWidth: 1, borderColor: '#D4A574', height: 46, marginRight: 10,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14, marginLeft: 10 },
  addButton: {
    backgroundColor: '#D4A574', flexDirection: 'row', alignItems: 'center',
    borderRadius: 25, paddingHorizontal: 14, paddingVertical: 10,
  },
  addButtonText: { color: '#fff', fontSize: 14, marginLeft: 4, fontWeight: '700' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40, paddingTop: 60 },
  emptyTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: 15, marginBottom: 8 },
  emptySubtitle: { color: '#aaa', fontSize: 14, textAlign: 'center' },
});
```
