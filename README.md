# Localji — Hyperlocal Deals Discovery & Digital Coupon Platform

Localji is a mobile-first hyperlocal deals discovery and digital coupon platform for **Android** and **iOS**, built with React Native CLI (Context + `useReducer` state management, centralized `axios` service layer, and an orange-and-white liquid-glass + Blinkit-inspired design system) paired with a Node.js + Express + SQLite ACID backend.

---

## 1. Architecture Overview

- **Mobile App (Root `App.js`, `index.js`, `src/`):**
  - **Design System:** Warm alabaster/white & `#FF6200` orange palette (`src/theme/liquidGlassTheme.js`, `src/Utils/colors.js`) with `GlassCard`, `AppScreenWrapper`, `CustomHeader`, `CustomButton`, `CustomInput`, and `KeyboardAwareContainer` (dynamic keyboard height tracking + auto-scroll to focused inputs).
  - **State Management:** Native React Context API + `useReducer` + action constants (`src/Utils/actions.js`), partitioned across `login_context.js`, `basic_context.js`, `offer_context.js`, `coupon_context.js`, `merchant_context.js`, and `admin_context.js`.
  - **Navigation:** `@react-navigation/native` v7 Native Stack (`src/Navigation.js`) + role-aware Bottom Tabs (`src/Screens/MainTab.js`) for **Customer** (Home, Explore, Wallet), **Merchant** (Dashboard, Campaigns, Scan QR, Profile), and **Admin** (Overview, Merchants, Reports, Brands, Profile).
- **Backend (`backend/`):**
  - **API Server:** Express.js (`/api/v1/*`) with `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `10mb` JSON payload limit (for base64 photo uploads), and JWT access + refresh token rotation.
  - **Database:** Normalized relational schema (`backend/src/db/schema.sql`) using SQLite (`node:sqlite` `DatabaseSync`) with idempotent column migrations (`backend/src/db/connection.js`), foreign keys, check constraints, and `BEGIN IMMEDIATE` atomic transactions.
  - **Coupon Integrity:** Separates `coupon_campaigns`, `user_coupons`, and `redemptions`. Uses atomic conditional updates for issuance and idempotent two-step QR validation + redemption confirmation.

---

## 2. Core App Functionalities

### Onboarding & Authentication
- **Liquid-Glass Welcome Screen:** Interactive swipe-up glass dome (`WelcomeScreen.js`) that transitions seamlessly into `LoginScreen`.
- **GPS-Default Registration:** New users automatically default to their detected GPS city/coordinates (`RegisterScreen.js` + `BasicContext`), with password whitespace trimming on login, signup, and password change.
- **Account Management:** Edit profile photo (camera/gallery), name, phone, city, neighborhood/address, and bio (`EditProfileScreen.js`), change password (`ChangePasswordScreen.js`), personalize deal interests (`OnboardingInterestsScreen.js`), or permanently delete account.

### Customer Experience
- **Home Discovery (`HomeScreen.js`):**
  - Sticky header with Localji logo, greeting, GPS/city selector (fast 120ms Indian city search), **Total Saved (`₹...`)** pill, notifications bell, and profile avatar button.
  - Sticky search bar and **2×4 category icon grid** that smoothly collapses into **1 compact row** while scrolling.
  - **Total Saved** summary banner (taps to `SavingsScreen`), Spotlight deal card, **Hot Deals Near You**, and **Popular Local Stores**.
- **Explore & Filtering (`ExploreScreen.js`):**
  - 3 modes: **Offers**, **Merchants**, and **Brands**.
  - Search bar with integrated **Filter** (category, 20%+ off) and **Sort** (newest, nearest, highest %, popular) modal sheets, plus horizontal category pills and 2-column discovery grids.
- **Offer & Store Pages (`OfferDetailsScreen.js`, `MerchantProfileScreen.js`):**
  - Swipeable multi-photo store gallery with full-screen tap-to-zoom preview, highlights, opening hours, website, and Follow/Unfollow store.
  - **Instant Coupon Claiming:** Claiming turns the CTA immediately to **Already Claimed (Check Wallet)** and opens the signed QR voucher (`CouponQRScreen.js`).
  - **Reviews & Ratings:** Top average rating pill (`★ 4.7 (3)`), `5★..1★` rating breakdown bars, and full **Write / Edit / Delete** support for a user's own reviews.
- **Wallet, Following & Savings (`WalletScreen.js`, `FollowingMerchantsScreen.js`, `SavingsScreen.js`):**
  - Manage active/redeemed/expired vouchers, view followed businesses from the Profile stats row, and inspect total savings & redemption history.

### Merchant & Staff Portal
- **Business Profile & Photo Gallery (`MerchantRegisterScreen.js`, `MerchantSettingsScreen.js`):**
  - Multi-photo gallery upload (camera/gallery, up to 10 photos) with cover tag and full-screen preview, plus opening hours, price range, website, highlights, and rich business description.
- **Merchant Hub (`MerchantDashboardScreen.js`):**
  - Live views, coupons issued, redemptions, redemption rate, discounts given, recent redemption feed, and **Customer Reviews** summary + list.
- **Campaigns & QR Redemption (`CampaignListScreen.js`, `AddEditCampaignScreen.js`, `QRScannerScreen.js`):**
  - Create, edit, pause, and activate percentage or fixed-amount coupon campaigns with cover images.
  - Camera QR scanner + manual token/code validation with live bill discount preview and idempotent redemption confirmation.
- **Team & Staff Roles:** Invite existing users as **Staff** (QR scan) or **Manager** (QR scan + campaign management) with user consent invitations (`ProfileScreen.js`).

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

### Seeded Development Accounts

#### Admin
| Role | Email | Password | City |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@localji.in` | `Admin@123` | Bengaluru |

#### Customers (10 Accounts — Password: `Customer@123`)
| Name | Email | Password | City |
| :--- | :--- | :--- | :--- |
| Aarav Sharma | `customer@localji.in` | `Customer@123` | Bengaluru |
| Neha Verma | `neha@localji.in` | `Customer@123` | Bengaluru |
| Rohan Kulkarni | `rohan@localji.in` | `Customer@123` | Bengaluru |
| Ananya Rao | `ananya@localji.in` | `Customer@123` | Bengaluru |
| Vikram Menon | `vikram@localji.in` | `Customer@123` | Bengaluru |
| Kavya Shetty | `kavya@localji.in` | `Customer@123` | Bengaluru |
| Devansh Patel | `devansh@localji.in` | `Customer@123` | Rajkot |
| Diya Jadeja | `diya.jadeja@localji.in` | `Customer@123` | Rajkot |
| Karan Parmar | `karan@localji.in` | `Customer@123` | Rajkot |
| Meera Shah | `meera@localji.in` | `Customer@123` | Rajkot |

#### Merchants (15 Approved Businesses — Password: `Merchant@123`)
**Bengaluru (10 Businesses across all 8 categories):**
| Business Name | Category | Email | Password |
| :--- | :--- | :--- | :--- |
| Roma Artisan Pizzeria | Food & Dining | `merchant@localji.in` | `Merchant@123` |
| Koramangala Roast & Brew | Cafes & Bakery | `coffee@localji.in` | `Merchant@123` |
| Aura Wellness Salon & Spa | Salon & Spa | `aura@localji.in` | `Merchant@123` |
| IronPeak Strength & Pilates | Fitness & Gym | `ironpeak@localji.in` | `Merchant@123` |
| Loom & Linen Studio | Fashion & Retail | `loom@localji.in` | `Merchant@123` |
| VoltHub Gadgets & Audio | Electronics | `volthub@localji.in` | `Merchant@123` |
| GreenBasket Organic Market | Groceries | `greenbasket@localji.in` | `Merchant@123` |
| CineDome Bowling & Arcade | Entertainment | `cinedome@localji.in` | `Merchant@123` |
| SpiceTrail Coastal Kitchen | Food & Dining | `spicetrail@localji.in` | `Merchant@123` |
| Crumb & Butter Patisserie | Cafes & Bakery | `crumb@localji.in` | `Merchant@123` |

**Rajkot (5 Businesses):**
| Business Name | Category | Email | Password |
| :--- | :--- | :--- | :--- |
| Kathiyawad Haveli Dining | Food & Dining | `haveli.rajkot@localji.in` | `Merchant@123` |
| Saffron & Steam Cafe | Cafes & Bakery | `saffron.rajkot@localji.in` | `Merchant@123` |
| Royal Glow Salon & Studio | Salon & Spa | `royalglow.rajkot@localji.in` | `Merchant@123` |
| Saurashtra Threads & Ethnic | Fashion & Retail | `threads.rajkot@localji.in` | `Merchant@123` |
| TechZone Mobile & Audio | Electronics | `techzone.rajkot@localji.in` | `Merchant@123` |

*(Each seeded merchant includes 3–4 gallery photos, detailed descriptions, opening hours, highlights, price ranges, active coupon campaigns, and 3–4 customer reviews.)*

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
*Note: Update `BASE_URL` in `src/Utils/baseUrl.js` to your PC's LAN IP (e.g., `http://192.168.1.40:4000/api/v1/`) when running on a physical Android phone over Wi-Fi, or run `adb reverse tcp:8081 tcp:8081` if Metro isn't reachable.*

---

## 6. Key API Endpoints (`/api/v1`)

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET|PUT /auth/profile`, `POST /auth/change-password`, `POST /auth/interests`, `POST /auth/delete-account`
- **Public & Discovery:** `GET /categories`, `GET /cities`, `GET /location/resolve`, `GET /offers/home`, `GET /offers/search`, `GET /offers/:id`, `GET /merchants`, `GET /merchants/following`, `GET /merchants/:id`, `GET /brand-offers`
- **Customer Actions:** `POST /merchants/follow`, `POST /reviews`, `PUT /reviews/:id`, `DELETE /reviews/:id`, `POST /reports`, `POST /coupons/claim`, `GET /coupons/wallet`, `GET /coupons/:id`, `GET /savings`, `GET /notifications`, `POST /notifications/read`
- **Merchant:** `POST /merchant/register`, `GET /merchant/dashboard`, `PUT /merchant/profile`, `GET /merchant/reviews`, `GET|POST /merchant/campaigns`, `PUT /merchant/campaigns/:id`, `POST /merchant/campaigns/toggle-status`, `POST /merchant/redemptions/validate`, `POST /merchant/redemptions/confirm`, `GET|POST /merchant/staff`, `PUT|DELETE /merchant/staff/:id`, `GET /merchant/staff-invitations`, `POST /merchant/staff-invitations/:id/respond`
- **Admin:** `GET /admin/analytics`, `GET /admin/merchants`, `POST /admin/merchants/status`, `GET /admin/reports`, `POST /admin/offers/moderate`, `POST|PUT /admin/brand-offers`, `POST /admin/categories`, `GET /admin/audit-logs`

---

## 7. Testing

### Backend Integration & Concurrency Tests
```bash
cd backend
npm test
```
Tests cover auth, token expiry, password change, extended profile & merchant photo updates, RBAC, merchant approval gating, campaign validation, atomic concurrent coupon claims, QR validation vs redemption separation, idempotent concurrent redemption, staff consent/hierarchy, savings calculation, and admin brand offers.

### Mobile Unit Tests
```bash
# From repository root
npx jest __tests__/ --watchAll=false
```
