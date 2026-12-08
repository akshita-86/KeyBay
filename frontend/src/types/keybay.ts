export type RoType = "OEM_WARRANTY" | "CUSTOMER_PAY";
export type ApprovalStatus = "PENDING" | "APPROVED" | "DECLINED";
export type SorStatus = "QUEUED" | "ORDERED" | "HELD";
export type PartBrandType = "OEM" | "AFTERMARKET";
export type SorActionType =
  | "SELECT_STORE_1"
  | "SELECT_STORE_2"
  | "SUBSTITUTE"
  | "HOLD"
  | "CONFIRM_ORDER";

export interface RepairOrder {
  id: number;
  ro_number: string;
  vin: string;
  vehicle_year: number;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_trim: string;
  ro_type: RoType;
  customer_approval_status: ApprovalStatus;
  bay_number: string;
  mechanic_name: string;
  advisor_name: string;
}

export interface PartOption {
  sku: string;
  name: string;
  category: string;
  part_brand_type: PartBrandType;
  list_price: number;
}

export interface VinDecoded {
  vin: string;
  year: number | null;
  make: string;
  model: string;
  trim: string;
  drive_type: string;
  engine_displacement: string;
  source: string;
}

export interface ParsedPartDetails {
  part_name: string;
  position: string;
  symptom: string;
  urgency: string;
  suggested_category: string;
  confidence: number;
}

export interface ParsePreviewResponse {
  ro_id: number;
  ro_number: string;
  ro_type: RoType;
  scrubbed_note: string;
  redacted_items: Array<{ type: string; token: string }>;
  redacted_count: number;
  vin_decoded: VinDecoded;
  parsed_part: ParsedPartDetails;
  matched_sku: string;
  matched_part_name: string;
  part_brand_type: PartBrandType;
  trim_confidence: number;
  alternatives: PartOption[];
  warranty_rule_hint: string;
}

export interface ConfirmLookupRequest {
  ro_id: number;
  scrubbed_note: string;
  confirmed_sku: string;
  parsed_part_name: string;
  parsed_position: string;
  parsed_symptom: string;
  urgency: string;
  trim_confidence: number;
  vin_decoded: VinDecoded | Record<string, unknown>;
}

export interface StoreQuote {
  store_id: number;
  store_code: string;
  store_name: string;
  is_main: boolean;
  qty_on_hand: number;
  unit_price: number;
  delivery_fee: number;
  total_cost: number;
  eta_minutes: number;
}

export interface BrandOptionQuotes {
  sku: string;
  part_name: string;
  part_brand_type: PartBrandType;
  store_quotes: StoreQuote[];
}

export interface QueueItem {
  id: string;
  ro_id: number;
  ro_number: string;
  vin: string;
  vehicle_display: string;
  ro_type: RoType;
  customer_approval_status: ApprovalStatus;
  bay_number: string;
  mechanic_name: string;
  advisor_name: string;
  raw_note_scrubbed: string;
  parsed_part_name: string;
  parsed_position: string;
  parsed_symptom: string;
  urgency: string;
  matched_sku: string;
  part_brand_type: PartBrandType;
  oem_equivalent_sku: string | null;
  trim_confidence: number;
  vin_decoded: Record<string, unknown>;
  store_quotes: StoreQuote[];
  brand_options: BrandOptionQuotes[];
  status: SorStatus;
  selected_store_id: number | null;
  selected_store_code: string | null;
  total_cost: number | null;
  eta_minutes: number | null;
  version: number;
  ordered_at: string | null;
  created_at: string;
}

export interface AdvisorApprovalPayload {
  ro_id: number;
  ro_number: string;
  approval_status: ApprovalStatus;
  updated_sors: QueueItem[];
}

export interface WsEventEnvelope {
  event: "sor.synced" | "advisor.approval_updated" | "sor.action_completed";
  payload: unknown;
  timestamp: string;
}

export interface SystemTraceEvent {
  id: string;
  time: string;
  stage: "AI_PARSE" | "STORE_SYNC" | "ADVISOR" | "DB_LOCK" | "WS";
  title: string;
  detail: string;
}

export interface DemoScenarioPreset {
  roNumber: string;
  note: string;
  nonce: number;
}
