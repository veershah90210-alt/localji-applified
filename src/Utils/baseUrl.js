export const BASE_URL = 'http://localhost:4000/api/v1/';

export const ACCEPT_HEADER = 'application/x.localji.v1+json';

// System & Version
export const get_version_url = BASE_URL + 'get-version';

// Authentication & Profile
export const login_check_url = BASE_URL + 'auth/login';
export const register_url = BASE_URL + 'auth/register';
export const refresh_token_url = BASE_URL + 'auth/refresh';
export const logout_url = BASE_URL + 'auth/logout';
export const profile_url = BASE_URL + 'auth/profile';
export const change_password_url = BASE_URL + 'auth/change-password';
export const update_interests_url = BASE_URL + 'auth/interests';
export const delete_user_url = BASE_URL + 'auth/delete-account';

// Master Data & Notifications
export const get_categories_url = BASE_URL + 'categories';
export const get_cities_url = BASE_URL + 'cities';
export const resolve_location_url = BASE_URL + 'location/resolve';
export const get_notifications_url = BASE_URL + 'notifications';
export const mark_notification_read_url = BASE_URL + 'notifications/read';

// Customer Discovery
export const get_home_feed_url = BASE_URL + 'offers/home';
export const search_offers_url = BASE_URL + 'offers/search';
export const unified_search_url = BASE_URL + 'search';
export const get_offer_detail_url = BASE_URL + 'offers/';
export const get_merchant_detail_url = BASE_URL + 'merchants/';
export const toggle_favorite_url = BASE_URL + 'offers/favorite';
export const toggle_follow_url = BASE_URL + 'merchants/follow';
export const add_review_url = BASE_URL + 'reviews';
export const report_offer_url = BASE_URL + 'reports';
export const get_brand_offers_url = BASE_URL + 'brand-offers';

// Customer Coupons & Savings
export const claim_coupon_url = BASE_URL + 'coupons/claim';
export const get_wallet_url = BASE_URL + 'coupons/wallet';
export const get_coupon_detail_url = BASE_URL + 'coupons/';
export const get_savings_url = BASE_URL + 'savings';

// Merchant Endpoints
export const merchant_register_url = BASE_URL + 'merchant/register';
export const merchant_dashboard_url = BASE_URL + 'merchant/dashboard';
export const merchant_profile_url = BASE_URL + 'merchant/profile';
export const merchant_campaigns_url = BASE_URL + 'merchant/campaigns';
export const merchant_campaign_toggle_url = BASE_URL + 'merchant/campaigns/toggle-status';
export const merchant_validate_qr_url = BASE_URL + 'merchant/redemptions/validate';
export const merchant_confirm_redemption_url = BASE_URL + 'merchant/redemptions/confirm';
export const merchant_staff_url = BASE_URL + 'merchant/staff';
export const merchant_staff_invitations_url = BASE_URL + 'merchant/staff-invitations';

// Admin Endpoints
export const admin_analytics_url = BASE_URL + 'admin/analytics';
export const admin_merchants_url = BASE_URL + 'admin/merchants';
export const admin_merchant_status_url = BASE_URL + 'admin/merchants/status';
export const admin_reports_url = BASE_URL + 'admin/reports';
export const admin_moderate_offer_url = BASE_URL + 'admin/offers/moderate';
export const admin_brand_offers_url = BASE_URL + 'admin/brand-offers';
export const admin_categories_url = BASE_URL + 'admin/categories';
export const admin_audit_logs_url = BASE_URL + 'admin/audit-logs';
