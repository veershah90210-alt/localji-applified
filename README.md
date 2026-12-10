# Localji — Hyperlocal Deals Discovery & Digital Coupon Platform

Localji is a mobile-first hyperlocal deals discovery and digital coupon platform for **Android** and **iOS**, built strictly following `PROJECT_GUIDELINES.md` (React Native CLI, Context + Reducer state management, centralized `axios` service layer, dark & gold design system) paired with a Node.js + Express + SQLite ACID backend.

---

## 1. Architecture Overview

- **Mobile App (Root `App.js`, `index.js`, `src/`):**
  - **State Management:** Native React Context API + `useReducer` + action constants (`src/Utils/actions.js`), partitioned across `login_context.js`, `basic_context.js`, `offer_context.js`, `coupon_context.js`, `merchant_context.js`, `admin_context.js`.
  - **Navigation:** `@react-navigation/native` v7 Native Stack (`src/Navigation.js`) + role-aware Bottom Tabs (`src/Screens/MainTab.js`) for **Customer**, **Merchant**, and **Admin** roles.
  - **Design System:** Dark luxury gradient (`#1a1a1a`, `#2d2d2d`, `#1a1a1a`) with gold accent (`#D4A574`) in `src/Utils/colors.js`.
  - **Dedicated Cards:** All `FlatList` items are rendered via dedicated components in `src/Component/`.
- **Backend (`backend/`):**
  - **API Server:** Express.js (`/api/v1/*`) with `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, and JWT access + refresh token rotation.
  - **Database:** Normalized relational schema (`backend/src/db/schema.sql`) using SQLite (`node:sqlite` `DatabaseSync`) with foreign keys, check constraints, unique constraints, indexes, and `BEGIN IMMEDIATE` atomic transactions.
  - **Coupon Integrity:** Separates `coupon_campaigns`, `user_coupons`, and `redemptions`. Uses atomic conditional updates for issuance and idempotent two-step QR validation + redemption confirmation.

---

## 2. Environment Configuration

1. Copy `.env.example` to `backend/.env`:
   ```bash
   cp .env.example backend/.env
   ```
2. Update `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `QR_HMAC_SECRET` in `backend/.env` before deploying to production.

---

## 3. Database Setup, Migrations & Seeding

```bash
cd backend
npm install
npm run migrate
npm run seed
```

### Seeded Development Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@localji.in` | `Admin@123` |
| **Merchant** | `merchant@localji.in` | `Merchant@123` |
| **Customer** | `customer@localji.in` | `Customer@123` |

---

## 4. Running the Application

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
*Note: `src/Utils/baseUrl.js` automatically uses `http://10.0.2.2:4000/api/v1/` on Android emulator and `http://localhost:4000/api/v1/` on iOS simulator.*

---

## 5. Key API Endpoints (`/api/v1`)

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET|PUT /auth/profile`, `POST /auth/interests`, `POST /auth/delete-account`
- **Public & Discovery:** `GET /categories`, `GET /cities`, `GET /offers/home`, `GET /offers/search`, `GET /offers/:id`, `GET /merchants/:id`, `GET /brand-offers`
- **Customer Actions:** `POST /offers/favorite`, `POST /merchants/follow`, `POST /reviews`, `POST /reports`, `POST /coupons/claim`, `GET /coupons/wallet`, `GET /coupons/:id`, `GET /savings`, `GET /notifications`
- **Merchant:** `POST /merchant/register`, `GET /merchant/dashboard`, `PUT /merchant/profile`, `GET|POST /merchant/campaigns`, `PUT /merchant/campaigns/:id`, `POST /merchant/campaigns/toggle-status`, `POST /merchant/redemptions/validate`, `POST /merchant/redemptions/confirm`, `GET|POST /merchant/staff`
- **Admin:** `GET /admin/analytics`, `GET /admin/merchants`, `POST /admin/merchants/status`, `GET /admin/reports`, `POST /admin/offers/moderate`, `POST|PUT /admin/brand-offers`, `POST /admin/categories`, `GET /admin/audit-logs`

---

## 6. Testing

### Backend Integration & Concurrency Tests
```bash
cd backend
npm test
```
Tests cover auth, token expiry, RBAC, merchant approval gating, campaign validation, atomic concurrent coupon claims, QR validation vs redemption separation, idempotent concurrent redemption, savings calculation, and admin brand offers.

### Mobile Unit Tests
```bash
# From repository root
npm test
```

---

## 7. Known Limitations & Deployment Notes

- **Native Android/iOS Builds:** Native `android/` and `ios/` folders are generated via React Native CLI (`npx react-native init` or Gradle/Xcode setup) when building on a machine with Android Studio / Xcode installed.
- **Push Notifications:** In-app notifications are persisted in the `notifications` table and fetched via `/notifications`; remote FCM/APNs push delivery requires adding Firebase/APNs credentials.
- **Database Scaling:** Local development uses SQLite (`node:sqlite`); for multi-instance production deployment, migrate `backend/src/db/schema.sql` to PostgreSQL + PostGIS using `DATABASE_URL` in `.env`.
