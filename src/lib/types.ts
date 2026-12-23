export type ThemeType = "cafe" | "indian";
export type RestaurantStatus = "active" | "suspended";
export type PlanCode = "free" | "pro";
export type VisitSource = "qr" | "direct" | "social" | "search";
export type DeviceType = "mobile" | "tablet" | "desktop";

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  price_inr: number;
  features: {
    max_items: number;
    max_banners: number;
    ocr_extraction: boolean;
    advanced_analytics: boolean;
    custom_colors: boolean;
  };
  created_at: string;
}

export interface Restaurant {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string;
  logo_url: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  google_maps_url: string;
  opening_hours: string;
  instagram_url: string;
  website_url: string;
  status: RestaurantStatus;
  is_published: boolean;
  has_unpublished_changes: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RestaurantMember {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: "owner" | "manager" | "staff";
  created_at: string;
}

export interface RestaurantSettings {
  id: string;
  restaurant_id: string;
  theme: ThemeType;
  primary_color: string;
  secondary_color: string;
  currency_symbol: string;
  show_unavailable_items: boolean;
  updated_at: string;
}

export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string;
  price_inr: number;
  image_url: string;
  is_veg: boolean;
  is_available: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Banner {
  id: string;
  restaurant_id: string;
  title: string;
  subtitle: string;
  promo_text: string;
  image_url: string;
  is_enabled: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface MenuSnapshot {
  restaurant: Pick<
    Restaurant,
    | "id"
    | "name"
    | "slug"
    | "description"
    | "logo_url"
    | "phone"
    | "email"
    | "address"
    | "city"
    | "state"
    | "google_maps_url"
    | "opening_hours"
    | "instagram_url"
    | "website_url"
  >;
  settings: Pick<
    RestaurantSettings,
    "theme" | "primary_color" | "secondary_color" | "currency_symbol" | "show_unavailable_items"
  >;
  categories: MenuCategory[];
  items: MenuItem[];
  banners: Banner[];
}

export interface MenuVersion {
  id: string;
  restaurant_id: string;
  version_number: number;
  snapshot: MenuSnapshot;
  published_by: string | null;
  created_at: string;
}

export interface MenuUpload {
  id: string;
  restaurant_id: string;
  file_name: string;
  file_url: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface ExtractedMenuItemDraft {
  temp_id: string;
  name: string;
  description: string;
  price_inr: number;
  category_name: string;
  image_url?: string;
  is_veg: boolean;
}

export interface MenuExtractionJob {
  id: string;
  restaurant_id: string;
  upload_ids: string[];
  status: "pending" | "processing" | "completed" | "failed";
  provider: "openrouter" | "openai" | "gemini" | "demo";
  extracted_payload: ExtractedMenuItemDraft[];
  created_at: string;
}

export interface QRCodeRecord {
  id: string;
  restaurant_id: string;
  target_url: string;
  scan_count: number;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  restaurant_id: string;
  plan_id: string;
  plan_code: PlanCode;
  status: "active" | "past_due" | "cancelled";
  started_at: string;
  renews_at: string | null;
}

export interface MenuVisit {
  id: string;
  restaurant_id: string;
  session_id: string;
  source: VisitSource;
  device_type: DeviceType;
  visited_at: string;
  is_demo?: boolean;
}

export interface AnalyticsEvent {
  id: string;
  restaurant_id: string;
  session_id: string;
  event_type: "page_view" | "qr_scan" | "category_view" | "item_view" | "search";
  metadata: Record<string, string | number | boolean>;
  created_at: string;
  is_demo?: boolean;
}

export interface DailyAnalytics {
  id: string;
  restaurant_id: string;
  day: string; // YYYY-MM-DD
  total_visits: number;
  unique_visitors: number;
  qr_visits: number;
  is_demo?: boolean;
}

export interface ItemView {
  id: string;
  restaurant_id: string;
  menu_item_id: string;
  view_count: number;
  last_viewed_at: string;
  is_demo?: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: "super_admin" | "support";
  password_hash: string;
  created_at: string;
}

export interface AiUsageLog {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_slug: string;
  user_id: string;
  user_email: string;
  feature: "ai_menu_design" | "ai_menu_ocr" | "ai_menu_studio";
  provider: "openrouter" | "openai" | "gemini" | "demo";
  prompt_or_input: string;
  output_summary: string;
  status: "completed" | "failed";
  units: number;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_type: "admin" | "owner" | "system";
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface PlatformAiConfig {
  openrouter_api_key: string;
  model: string;
  updated_at: string | null;
  updated_by: string | null;
}

export interface DatabaseState {
  users: User[];
  plans: Plan[];
  restaurants: Restaurant[];
  restaurant_members: RestaurantMember[];
  restaurant_settings: RestaurantSettings[];
  menu_categories: MenuCategory[];
  menu_items: MenuItem[];
  banners: Banner[];
  menu_versions: MenuVersion[];
  menu_uploads: MenuUpload[];
  menu_extraction_jobs: MenuExtractionJob[];
  qr_codes: QRCodeRecord[];
  subscriptions: Subscription[];
  menu_visits: MenuVisit[];
  analytics_events: AnalyticsEvent[];
  daily_analytics: DailyAnalytics[];
  item_views: ItemView[];
  admin_users: AdminUser[];
  audit_logs: AuditLog[];
  ai_usage_logs: AiUsageLog[];
  platform_ai_config?: PlatformAiConfig;
}
