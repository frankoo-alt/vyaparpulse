import type {
  AIAssistantPersona,
  AssistantResponse,
  BusinessProfile,
  CompanyConfig,
  CustomersResponse,
  ExpenseDraft,
  ForecastResponse,
  InventoryResponse,
  OverviewResponse,
  ProfitabilityResponse,
  SkuDraft,
  WhatIfResponse,
} from '../types'

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(txt || `Request failed (${res.status})`)
  }
  return res.json()
}

export const api = {
  businesses: () => getJson<{ businesses: BusinessProfile[] }>('/api/businesses'),
  getCompany: (id: string) => getJson<CompanyConfig>(`/api/companies/${encodeURIComponent(id)}`),
  saveCompany: async (payload: {
    id?: string
    name: string
    sector: string
    city: string
    tagline: string
    skus: SkuDraft[]
    expenses: ExpenseDraft[]
    generate_starter_sales: boolean
  }) => {
    const res = await fetch('/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to save company' }))
      throw new Error(err.detail || 'Failed to save company')
    }
    return res.json() as Promise<{ profile: BusinessProfile; data_quality: Record<string, unknown> }>
  },
  deleteCompany: async (id: string) => {
    const res = await fetch(`/api/companies/${encodeURIComponent(id)}`, { method: 'DELETE' })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
  addTransaction: async (companyId: string, payload: Record<string, unknown>) => {
    const res = await fetch(`/api/companies/${encodeURIComponent(companyId)}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to add sale' }))
      throw new Error(err.detail || 'Failed to add sale')
    }
    return res.json()
  },
  overview: (businessId: string, days: number) =>
    getJson<OverviewResponse>(`/api/overview?business_id=${encodeURIComponent(businessId)}&days=${days}`),
  forecast: (businessId: string, horizon: number, category?: string, sku?: string) => {
    const p = new URLSearchParams({ business_id: businessId, horizon: String(horizon) })
    if (category && category !== 'ALL') p.set('category', category)
    if (sku && sku !== 'ALL') p.set('sku', sku)
    return getJson<ForecastResponse>(`/api/forecast?${p.toString()}`)
  },
  inventory: (businessId: string) =>
    getJson<InventoryResponse>(`/api/inventory?business_id=${encodeURIComponent(businessId)}`),
  customers: (businessId: string) =>
    getJson<CustomersResponse>(`/api/customers?business_id=${encodeURIComponent(businessId)}`),
  profitability: (businessId: string, days: number) =>
    getJson<ProfitabilityResponse>(`/api/profitability?business_id=${encodeURIComponent(businessId)}&days=${days}`),
  whatIf: async (payload: {
    business_id: string
    days: number
    price_change_pct: number
    discount_change_pct: number
    marketing_boost_pct: number
    restock_budget_pct: number
    collection_recovery_pct: number
  }): Promise<WhatIfResponse> => {
    const res = await fetch('/api/what-if', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
  assistants: () => getJson<{ assistants: AIAssistantPersona[] }>('/api/assistant/assistants'),
  suggestions: () => getJson<{ questions: string[] }>('/api/assistant/suggestions'),
  ask: async (payload: {
    business_id: string
    days: number
    question: string
    assistant_id?: string
    llm_provider?: string
    llm_api_key?: string
  }): Promise<AssistantResponse> => {
    const res = await fetch('/api/assistant/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error(await res.text())
    return res.json()
  },
  previewCsv: async (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload/preview', { method: 'POST', body: fd })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Preview failed' }))
      throw new Error(err.detail || 'Preview failed')
    }
    return res.json() as Promise<{
      columns: string[]
      row_count: number
      suggested_mapping: Record<string, string | null>
      preview: Array<Record<string, string>>
    }>
  },
  commitCsv: async (
    file: File,
    mapping: Record<string, string | null>,
    datasetName: string,
    targetCompanyId?: string,
  ) => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('mapping_json', JSON.stringify(mapping))
    fd.append('dataset_name', datasetName)
    if (targetCompanyId) fd.append('target_company_id', targetCompanyId)
    const res = await fetch('/api/upload/commit', { method: 'POST', body: fd })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Import failed' }))
      throw new Error(err.detail || 'Import failed')
    }
    return res.json() as Promise<{ profile: BusinessProfile; data_quality: Record<string, unknown> }>
  },
}
