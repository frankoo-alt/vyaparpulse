export interface BusinessProfile {
  id: string
  name: string
  sector: string
  city: string
  tagline: string
  currency: string
  is_custom: boolean
  is_demo?: boolean
  skus_count?: number
  transactions_count?: number
  expenses_count?: number
}

export interface SkuDraft {
  sku?: string
  product_name: string
  category: string
  unit_price: number
  unit_cost: number
  gst: number
  current_stock: number
  lead_time_days: number
  supplier: string
}

export interface ExpenseDraft {
  expense_head: string
  amount: number
  month?: string
}

export interface CompanyConfig {
  id: string
  name: string
  sector: string
  city: string
  tagline: string
  skus: SkuDraft[]
  expenses: ExpenseDraft[]
  transactions?: Array<Record<string, unknown>>
}

export interface AIAssistantPersona {
  id: string
  name: string
  role: string
  tagline: string
  default_prompt: string
  quick_prompts: string[]
}

export interface ActionItem {
  id: string
  priority: 'High' | 'Medium' | 'Low'
  category: string
  title: string
  detail: string
  impact_label: string
  impact_value: number
  cta: string
  target_tab: TabKey
  how_computed: string
}

export type TabKey =
  | 'overview'
  | 'forecast'
  | 'inventory'
  | 'customers'
  | 'profit'
  | 'assistant'
  | 'data'

export interface OverviewResponse {
  profile: BusinessProfile
  data_quality: {
    total_rows: number
    date_range: string
    duplicates_removed: number
    missing_values_imputed: number
    outliers_flagged: number
    status: string
    cost_estimated?: boolean
  }
  period: { days: number; start: string; end: string }
  kpis: {
    revenue: number
    revenue_delta: number
    gross_profit: number
    gross_profit_delta: number
    gross_margin_pct: number
    margin_delta: number
    net_profit_est: number
    net_margin_pct: number
    opex: number
    orders: number
    orders_delta: number
    aov: number
    aov_delta: number
    repeat_rate_pct: number
    overdue_receivables: number
    total_receivables: number
    stockout_risk_count: number
    cash_locked_inventory: number
    health_score: number
    health_breakdown: {
      profitability: number
      growth: number
      inventory: number
      cash_flow: number
    }
  }
  revenue_series: Array<{ date: string; revenue: number; profit: number; orders: number }>
  categories: Array<{ category: string; revenue: number; profit: number; units: number; margin_pct: number }>
  payment_modes: Array<{ payment_mode: string; revenue: number; orders: number }>
  top_skus: Array<{ sku: string; product_name: string; category: string; revenue: number; profit: number; units: number; margin_pct: number }>
  low_margin_skus: Array<{ sku: string; product_name: string; category: string; revenue: number; profit: number; units: number; margin_pct: number }>
  anomalies: Array<{ date: string; revenue: number; expected: number; pct_diff: number; type: 'Spike' | 'Drop'; reason: string }>
  actions: ActionItem[]
}

export interface ForecastResponse {
  error?: string
  horizon: number
  filter: { category: string; sku: string }
  winner_model: { name: string; id: string; mape: number; rmse: number; mae: number; desc: string }
  model_comparison: Array<{ name: string; id: string; mape: number; rmse: number; mae: number; desc: string }>
  summary: {
    projected_revenue: number
    projected_daily_avg: number
    recent_period_revenue: number
    growth_vs_recent_pct: number
    best_mape: number
    festival_lift_pct: number
  }
  series: Array<{
    date: string
    actual: number | null
    forecast: number | null
    lower: number | null
    upper: number | null
    festival: string
  }>
  explainability: string
  available_categories: string[]
  available_skus: Array<{ sku: string; product_name: string; category: string }>
}

export interface InventoryItem {
  sku: string
  product_name: string
  category: string
  supplier: string
  current_stock: number
  daily_velocity: number
  lead_time_days: number
  days_of_cover: number
  safety_stock: number
  reorder_point: number
  eoq: number
  recommended_order_qty: number
  unit_cost: number
  unit_price: number
  inventory_value: number
  est_po_cost: number
  status: 'Critical' | 'Reorder Soon' | 'Dead Stock' | 'Overstock' | 'Healthy'
}

export interface InventoryResponse {
  summary: {
    total_skus: number
    total_inventory_value: number
    stockout_risk_count: number
    potential_lost_sales: number
    overstock_value: number
    dead_stock_value: number
    suggested_po_total: number
  }
  items: InventoryItem[]
  receivables: {
    total_receivables: number
    overdue_30_plus: number
    overdue_share_pct: number
    dso_days: number
    credit_readiness_score: number
    receivable_to_revenue_pct: number
    aging_buckets: Array<{ bucket: string; count: number; amount: number }>
    top_overdue_invoices: Array<{
      order_id: string
      customer_id: string
      customer_name: string
      date: string
      due_date: string
      payment_status: string
      amount: number
      age_days: number
    }>
  }
}

export interface CustomersResponse {
  summary: {
    total_customers: number
    champions_count: number
    at_risk_count: number
    at_risk_revenue: number
    repeat_customer_pct: number
    avg_ltv: number
  }
  segments: Array<{ segment: string; customers: number; revenue: number; avg_recency: number; avg_freq: number; rev_share_pct: number }>
  scatter_points: Array<{ customer: string; recency: number; frequency: number; monetary: number; segment: string }>
  churn_watchlist: Array<{
    customer_id: string
    customer_name: string
    segment: string
    recency_days: number
    orders: number
    lifetime_value: number
    churn_risk_pct: number
  }>
  bundles: Array<{
    product_a: string
    product_b: string
    co_orders: number
    support_pct: number
    confidence_pct: number
    lift: number
    suggested_offer: string
  }>
  new_vs_repeat: Array<{ month: string; new_rev: number; repeat_rev: number }>
}

export interface ProfitabilityResponse {
  waterfall: Array<{ label: string; amount: number; type: string }>
  expense_breakdown: Array<{ expense_head: string; amount: number }>
  sku_quadrant: Array<{
    sku: string
    product_name: string
    category: string
    revenue: number
    profit: number
    units: number
    avg_discount: number
    margin_pct: number
    quadrant: string
  }>
  medians: { revenue: number; margin_pct: number }
  summary: {
    net_revenue: number
    gross_margin_pct: number
    net_profit: number
    net_margin_pct: number
    total_discounts: number
    discount_leak_pct: number
    total_opex: number
  }
}

export interface WhatIfResponse {
  inputs: Record<string, number>
  baseline: { revenue: number; gross_profit: number; net_profit: number; gross_margin_pct: number; net_margin_pct: number }
  projected: {
    revenue: number
    gross_profit: number
    net_profit: number
    gross_margin_pct: number
    net_margin_pct: number
    cash_freed_from_overdue: number
    stockout_sales_recovered: number
  }
  deltas: { revenue_diff: number; revenue_pct: number; net_profit_diff: number; net_profit_pct: number }
  assumptions: string
}

export interface AssistantResponse {
  answer: string
  metrics: Array<{ label: string; value: string }>
  table: { headers: string[]; rows: string[][] } | null
  source: string
  follow_ups: string[]
  mode: string
  assistant?: AIAssistantPersona
}
