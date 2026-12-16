# Localji — Hyperlocal Deals Discovery & Digital Coupon Platform

Localji is a mobile-first hyperlocal deals discovery and digital coupon platform for **Android** and **iOS**, built with React Native CLI (Context + `useReducer` state management, centralized `axios` service layer, dual light/dark themes inspired by Swiggy & Uber) paired with a Node.js + Express + SQLite ACID backend.

---

## 1. Architecture Overview

- **Mobile App (`App.js`, `index.js`, `src/`):**
  - **Design System:** Light (`#F4F5F7` canvas / `#FFFFFF` cards) and sleek Dark (`#0B0D12` canvas / `#151821` cards) themes accented with `#FC8019` brand orange (`src/theme/liquidGlassTheme.js`, `src/Utils/colors.js`), custom dual-tone SVG icon suite (`LocaljiIcon`, `LocaljiLogo`), `ScalePressable`, `HomeSkeleton`, `ListSkeleton`, `SlidingSegmentedTabs`, `CustomHeader`, `CustomButton`, `CustomInput`, and `KeyboardAwareContainer`.
  - **State Management:** Native React Context API + `useReducer` + action constants (`src/Utils/actions.js`), partitioned across `login_context.js`, `basic_context.js`, `offer_context.js`, `coupon_context.js`, `merchant_context.js`, and `admin_context.js`, with `hasFetched` (`*_loaded`) gates so uncached screens show skeletons until initial data arrives.
  - **Navigation:** `@react-navigation/native` v7 Native Stack (`src/Navigation.js`) + custom spring/bezier sliding-pill `AnimatedTabBar` (`src/Screens/MainTab.js`) for **Customer** (Home, Explore, Saved), **Merchant** (Dashboard, Campaigns, Scan QR, Profile), and **Admin** (Overview, Merchants, Reports, Brands, Profile).
- **Backend (`backend/`):**
  - **API Server:** Express.js (`/api/v1/*`) with `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `10mb` JSON payload limit (for base64 photo uploads), and JWT access + refresh token rotation.
  - **Database:** Normalized relational schema (`backend/src/db/schema.sql`) using SQLite (`node:sqlite` `DatabaseSync`) with idempotent migrations (`backend/src/db/connection.js`), foreign keys, check constraints, and `BEGIN IMMEDIATE` atomic transactions.
  - **Coupon Integrity:** Campaigns support unlimited total claims (`total_limit = 0`) with 1 pass per customer inside the active `valid_from`–`valid_until` window (and still enforce `issued_count < total_limit` if an explicit cap `> 0` is set). Updating campaign `valid_until` automatically syncs `expires_at` on active claimed passes, and QR validation + redemption confirmation remain idempotent.

---

## 2. Core App Functionalities

### Onboarding & Authentication
- **Swipe-Up Welcome Screen:** Interactive welcome dome (`WelcomeScreen.js`) that transitions smoothly into `LoginScreen`.
- **GPS-Default Registration:** New users automatically default to their detected GPS city/coordinates (`RegisterScreen.js` + `BasicContext`), with password whitespace trimming on login, signup, and password change.
- **Account Management:** Edit profile photo (camera/gallery), name, phone, city, neighborhood/address, and bio (`EditProfileScreen.js`), toggle Dark/Light theme, change password (`ChangePasswordScreen.js`), personalize deal interests (`OnboardingInterestsScreen.js`), or permanently delete account.

### Customer Experience
- **Home Discovery (`HomeScreen.js`):**
  - Constant top header with `Localji` logo + wordmark, greeting, GPS/city selector, **Total Saved (`₹...`)** pill, notifications bell, and profile avatar.
  - **Live Inline Search Bar** between the 2×4 category grid and **Total Saved** banner, showing instant quick matches (`DEAL`, `STORE`, `BRAND`) and handing off queries directly to `ExploreTab`.
  - **Infinite Featured Carousel** (`spotlightItems`, prioritized by `is_featured` and backfilled up to 5 from nearby offers) with a native-driver sliding pill indicator, followed by deduplicated horizontal sections: **Hot Deals Near You**, **Neighborhood Favorites**, **Trending Right Now**, **Handpicked For You**, **Online Brand Offers**, and **Just Dropped Nearby**.
- **Explore & Filtering (`ExploreScreen.js`):**
  - Smooth `SlidingSegmentedTabs` switching between **Live Deals** (full-width Swiggy-style feed cards with a **`TOP PICK`** hero banner), **Stores** (horizontal store rows with active deal counts & distance), and **Brand Perks**.
  - Theme-aware **Filter** (category, 20%+ off covering both percentage & fixed deals) and **Sort** (newest, nearest, highest discount, popular) modal sheets.
- **Offer & Store Pages (`OfferDetailsScreen.js`, `MerchantProfileScreen.js`):**
  - Multi-photo store gallery with full-screen tap-to-zoom preview, direct **Call Store** (`tel:`) and **Google Maps** links, highlights, opening hours, and Follow/Unfollow store.
  - **Sticky Claim CTA & State Sync:** Instant Wallet update on claim, plus automatic detection of `Active` (**Already in Saved • View Pass**), `Redeemed` (**Already Redeemed • View Receipt**), `Expired` (**Offer Expired • View Details**), and paused/unavailable states.
  - **Reviews & Ratings:** Average rating pill, `5★..1★` breakdown bars, and full **Write / Edit / Delete** review management.
- **Saved Passes, Following & Savings (`WalletScreen.js`, `CouponQRScreen.js`, `FollowingMerchantsScreen.js`, `SavingsScreen.js`):**
  - Filter **Active / Redeemed / Expired** passes via `SlidingSegmentedTabs`, tap Coupon IDs to share QR passes (`CouponQRScreen.js`), view followed businesses, and track verified savings history.

### Merchant & Staff Portal
- **Business Profile & Photo Gallery (`MerchantRegisterScreen.js`, `MerchantSettingsScreen.js`):**
  - Multi-photo gallery upload (camera/gallery, up to 10 photos) with cover badge and preview, plus opening hours, price range, website, highlights, OpenStreetMap store picker / manual fallback, and full Indian city selector.
- **Merchant Hub (`MerchantDashboardScreen.js`):**
  - Live offer views, coupons issued, redemptions, redemption rate, discounts given, recent redemption feed, and customer reviews.
- **Offer Studio (`AddEditCampaignScreen.js`, `CampaignListScreen.js`):**
  - Live Customer Card Preview, 1-tap discount chips (`10%–50%` / `₹100–₹500`), validity duration presets (`7–90 Days`), quick terms chips, cover image upload, and limit-free publishing (`1 pass per user` within chosen dates; pause/edit anytime).
- **QR Validation & Team Roles (`QRScannerScreen.js`, `MerchantSettingsScreen.js`):**
  - On-demand camera QR scanner + manual token/code validation with bill discount calculation and idempotent confirmation.
  - Invite users as **Staff / Cashier** (QR scan) or **Manager** (QR scan + offer management) via consent invitations (`ProfileScreen.js`).

### Admin Console
- **Platform Governance:** Overview analytics (`AdminDashboardScreen.js`), merchant application approvals/rejections/suspensions (`AdminMerchantsScreen.js`), reported offer moderation (`AdminModerationScreen.js`), external brand offers (`AdminBrandOffersScreen.js`), category management (`AdminCategoriesScreen.js`), and audit logs (`AdminAuditLogsScreen.js`).

---

## 3. Environment Configuration

1. Copy `.env.example` to `backend/.env`:
   ```bash
   cp .env.example backend/.env
   ```
2. Update `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `QR_HMAC_SECRET` in `backend/.env` before deploying to production.

---

## 4. Database Setup, Migrations & Seeded Accounts

```bash
cd backend
npm install
npm run migrate
npm run seed
```

### Seeded Categories
`Fashion`, `Jewellery`, `Furniture`, `Electronics`, `Restaurants`, `Beauty`, `Fitness`, `Hotels`

### Seeded Development Accounts

#### Admin
| Role | Email | Password | City |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@localji.in` | `Admin@123` | Bengaluru |

#### Customers (Rajkot — Password: `Customer@123`)
| Name | Email | Password | City |
| :--- | :--- | :--- | :--- |
| Riya Kotecha | `customer@localji.in` | `Customer@123` | Rajkot |
| Ishaan Jadeja | `ishaan@localji.in` | `Customer@123` | Rajkot |
| Mahi Vaghela | `mahi@localji.in` | `Customer@123` | Rajkot |
| Kunjal Doshi | `kunjal@localji.in` | `Customer@123` | Rajkot |
| Harshil Gohil | `harshil@localji.in` | `Customer@123` | Rajkot |
| Bhumi Parmar | `bhumi@localji.in` | `Customer@123` | Rajkot |
| Yashraj Solanki | `yashraj@localji.in` | `Customer@123` | Rajkot |

#### Merchants (16 Approved Rajkot Businesses across all 8 Categories — Password: `Merchant@123`)
| Business Name | Category | Email | Password |
| :--- | :--- | :--- | :--- |
| Saffron Courtyard Kitchen | Restaurants | `merchant@localji.in` | `Merchant@123` |
| The Spice Veranda | Restaurants | `veranda.rajkot@localji.in` | `Merchant@123` |
| Kalaari Handloom & Couture | Fashion | `kalaari.rajkot@localji.in` | `Merchant@123` |
| VastraVibe Streetwear | Fashion | `vastravibe.rajkot@localji.in` | `Merchant@123` |
| SwarnaMahal Fine Jewels | Jewellery | `swarnamahal.rajkot@localji.in` | `Merchant@123` |
| KundanKraft Silver Studio | Jewellery | `kundankraft.rajkot@localji.in` | `Merchant@123` |
| TeakCraft Living Studio | Furniture | `teakcraft.rajkot@localji.in` | `Merchant@123` |
| ModNest Home & Decor | Furniture | `modnest.rajkot@localji.in` | `Merchant@123` |
| SonicWave Audio & Tech | Electronics | `sonicwave.rajkot@localji.in` | `Merchant@123` |
| PixelPulse Gadget Hub | Electronics | `pixelpulse.rajkot@localji.in` | `Merchant@123` |
| VelvetBloom Salon & Aesthetics | Beauty | `velvetbloom.rajkot@localji.in` | `Merchant@123` |
| Noor Botanicals Spa | Beauty | `noor.rajkot@localji.in` | `Merchant@123` |
| PulseForge Athletic Club | Fitness | `pulseforge.rajkot@localji.in` | `Merchant@123` |
| ZenCore Movement Studio | Fitness | `zencore.rajkot@localji.in` | `Merchant@123` |
| The Imperial Courtyard Hotel | Hotels | `imperial.rajkot@localji.in` | `Merchant@123` |
| Regency Crest Boutique Stay | Hotels | `regency.rajkot@localji.in` | `Merchant@123` |

*(Each seeded merchant includes gallery photos, descriptions, opening hours, highlights, price ranges, active campaigns, and customer reviews.)*

---

## 5. Running the Application

### Start Backend API
```bash
cd backend
npm start
# API runs on http://localhost:4000/api/v1/
```

### Start React Native Mobile App
```bash
# From repository root
npm install --legacy-peer-deps
npm start
# In another terminal:
npm run android   # or npm run ios
```
*Note: Update `BASE_URL` in `src/Utils/baseUrl.js` if connecting over LAN instead of `adb reverse tcp:4000 tcp:4000` & `adb reverse tcp:8081 tcp:8081`.*

---

## 6. Key API Endpoints (`/api/v1`)

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET|PUT /auth/profile`, `POST /auth/change-password`, `POST /auth/interests`, `POST /auth/delete-account`
- **Public & Discovery:** `GET /categories`, `GET /cities`, `GET /location/resolve`, `GET /offers/home`, `GET /offers/search`, `GET /offers/:id`, `GET /merchants`, `GET /merchants/following`, `GET /merchants/:id`, `GET /brand-offers`
- **Customer Actions:** `POST /merchants/follow`, `POST /reviews`, `PUT /reviews/:id`, `DELETE /reviews/:id`, `POST /reports`, `POST /coupons/claim`, `GET /coupons/wallet`, `GET /coupons/:id`, `GET /savings`, `GET /notifications`, `POST /notifications/read`
- **Merchant:** `POST /merchant/register`, `GET /merchant/dashboard`, `PUT /merchant/profile`, `GET /merchant/reviews`, `GET|POST /merchant/campaigns`, `PUT /merchant/campaigns/:id`, `POST /merchant/campaigns/toggle-status`, `POST /merchant/redemptions/validate`, `POST /merchant/redemptions/confirm`, `GET|POST /merchant/staff`, `PUT|DELETE /merchant/staff/:id`, `GET /merchant/staff-invitations`, `POST /merchant/staff-invitations/:id/respond`
- **Admin:** `GET /admin/analytics`, `GET /admin/merchants`, `POST /admin/merchants/status`, `GET /admin/reports`, `POST /admin/offers/moderate`, `POST|PUT /admin/brand-offers`, `POST /admin/categories`, `GET /admin/audit-logs`

---

## 7. Testing

Run all mobile unit tests and backend integration tests from the repository root:
```bash
npm test
```
Or run backend tests directly:
```bash
cd backend
npm test
```
Test suites cover location geo-distance helpers (`__tests__/location.test.js`), validation/formatting helpers (`__tests__/validation.test.js`), auth/coupon/merchant/theme reducers (`__tests__/reducers.test.js`), and full backend API + concurrency + RBAC flows (`backend/tests/api.test.js`).
