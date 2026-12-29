import { useState } from 'react'
import {
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  ReceiptIndianRupee,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { api } from '../lib/api'
import type { BusinessProfile } from '../types'

interface Props {
  businessId: string
  businesses: BusinessProfile[]
  onSelectBusiness: (id: string) => void
  onOpenAddCompany: () => void
  onEditCompany: (id: string) => void
  onDeleteCompany: (id: string) => void
  onDataChanged: () => void
  onCustomImported: (profile: BusinessProfile) => void
}

const REQUIRED_FIELDS = [
  { key: 'date', label: 'Date *' },
  { key: 'product_name', label: 'Product Name' },
  { key: 'sku', label: 'SKU / Code' },
  { key: 'category', label: 'Category' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'unit_price', label: 'Unit Price' },
  { key: 'revenue', label: 'Revenue / Line Total *' },
  { key: 'unit_cost', label: 'Unit Cost' },
  { key: 'cogs', label: 'COGS (Total Cost)' },
  { key: 'customer_id', label: 'Customer ID' },
  { key: 'customer_name', label: 'Customer Name' },
  { key: 'payment_mode', label: 'Payment Mode' },
  { key: 'payment_status', label: 'Payment Status' },
  { key: 'discount_pct', label: 'Discount %' },
  { key: 'order_id', label: 'Order / Invoice ID' },
]

export default function DataHubView({
  businessId,
  businesses,
  onSelectBusiness,
  onOpenAddCompany,
  onEditCompany,
  onDeleteCompany,
  onDataChanged,
  onCustomImported,
}: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [datasetName, setDatasetName] = useState('My Company Data')
  const [targetCompany, setTargetCompany] = useState<string>('')
  const [columns, setColumns] = useState<string[]>([])
  const [rowCount, setRowCount] = useState(0)
  const [preview, setPreview] = useState<Array<Record<string, string>>>([])
  const [mapping, setMapping] = useState<Record<string, string | null>>({})
  const [quality, setQuality] = useState<Record<string, unknown> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Manual Sales Entry state
  const manualCompanies = businesses.filter((b) => b.is_custom && b.id !== 'custom')
  const [saleCompanyId, setSaleCompanyId] = useState(
    manualCompanies.find((b) => b.id === businessId)?.id || manualCompanies[0]?.id || '',
  )
  const [saleDate, setSaleDate] = useState(new Date().toISOString().slice(0, 10))
  const [saleProduct, setSaleProduct] = useState('')
  const [saleQty, setSaleQty] = useState(1)
  const [salePrice, setSalePrice] = useState(500)
  const [saleDisc, setSaleDisc] = useState(0)
  const [saleCustomer, setSaleCustomer] = useState('')
  const [saleMode, setSaleMode] = useState('UPI')
  const [saleStatus, setSaleStatus] = useState('Paid')
  const [saleMsg, setSaleMsg] = useState('')

  const handleFile = async (f: File) => {
    setError('')
    setQuality(null)
    setFile(f)
    setDatasetName(f.name.replace(/\.csv$/i, '').replace(/[_-]+/g, ' '))
    setBusy(true)
    try {
      const res = await api.previewCsv(f)
      setColumns(res.columns)
      setRowCount(res.row_count)
      setPreview(res.preview)
      setMapping(res.suggested_mapping)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const commit = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const res = await api.commitCsv(file, mapping, datasetName, targetCompany || undefined)
      setQuality(res.data_quality)
      onCustomImported(res.profile)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const submitSale = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaleMsg('')
    const cid = saleCompanyId || manualCompanies[0]?.id
    if (!cid) {
      setSaleMsg('Please add a company first using "+ Add Company".')
      return
    }
    if (!saleProduct.trim()) {
      setSaleMsg('Enter a product name.')
      return
    }
    try {
      await api.addTransaction(cid, {
        date: saleDate,
        product_name: saleProduct.trim(),
        quantity: saleQty,
        unit_price: salePrice,
        discount_pct: saleDisc,
        customer_name: saleCustomer.trim() || 'Walk-in Customer',
        payment_mode: saleMode,
        payment_status: saleStatus,
      })
      setSaleMsg('Sale entry saved! All dashboards updated.')
      setSaleProduct('')
      setSaleCustomer('')
      onDataChanged()
    } catch (err) {
      setSaleMsg(`Error: ${(err as Error).message}`)
    }
  }

  return (
    <div className="space-y-6">
      {/* Workspaces (Demo Client + Manually Added Companies) */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Workspaces (Demo Client & Your Companies)</h3>
            <p className="text-xs text-slate-500">
              Explore the clean Demo Client or manually add, edit & analyze your own Indian MSME companies (persisted locally).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/export/sample-csv?business_id=${encodeURIComponent(businessId)}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Sample CSV
            </a>
            <button
              onClick={onOpenAddCompany}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Add Company
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {businesses.map((b) => {
            const active = b.id === businessId
            const canEdit = b.is_custom && b.id !== 'custom'
            return (
              <div
                key={b.id}
                className={`rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:border-emerald-300'
                }`}
              >
                <button onClick={() => onSelectBusiness(b.id)} className="text-left w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        b.is_demo
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-emerald-100/70 text-emerald-700'
                      }`}
                    >
                      {b.is_demo ? 'DEMO CLIENT' : b.sector}
                    </span>
                    {active && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-2">{b.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{b.city}</p>
                  <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">{b.tagline}</p>
                </button>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px]">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    {b.is_demo ? '18-month showcase data' : `${b.skus_count ?? 0} SKUs · ${b.transactions_count ?? 0} sales`}
                  </span>
                  {canEdit && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onEditCompany(b.id)}
                        className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-emerald-700 px-2 py-1 rounded-lg hover:bg-white"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        onClick={() => onDeleteCompany(b.id)}
                        className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-white"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Manual Sales Entry for User-Added Companies */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
            <ReceiptIndianRupee className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-900">Log Manual Sale Entry (INR ₹)</h3>
            <p className="text-xs text-slate-500">
              Record sales directly into any manually added company — charts, stock & AI update instantly.
            </p>
          </div>
        </div>

        {manualCompanies.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
            <span>You haven&apos;t added a company yet. Create one to start entering products, expenses & daily sales manually.</span>
            <button
              onClick={onOpenAddCompany}
              className="inline-flex items-center gap-1 font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Plus className="w-3.5 h-3.5" /> Add Your First Company
            </button>
          </div>
        ) : (
          <form onSubmit={submitSale} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Company</label>
              <select
                value={saleCompanyId || manualCompanies[0]?.id || ''}
                onChange={(e) => setSaleCompanyId(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-2.5 py-2 bg-white"
              >
                {manualCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Product Name *</label>
              <input
                value={saleProduct}
                onChange={(e) => setSaleProduct(e.target.value)}
                placeholder="e.g., Cardamom 500g"
                className="w-full border border-slate-200 rounded-xl px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Customer Name</label>
              <input
                value={saleCustomer}
                onChange={(e) => setSaleCustomer(e.target.value)}
                placeholder="Walk-in Customer"
                className="w-full border border-slate-200 rounded-xl px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={saleQty}
                onChange={(e) => setSaleQty(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-xl px-2.5 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Unit Price (₹)</label>
              <input
                type="number"
                min={0}
                value={salePrice}
                onChange={(e) => setSalePrice(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-xl px-2.5 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Payment Mode / Status</label>
              <div className="flex gap-1.5">
                <select
                  value={saleMode}
                  onChange={(e) => setSaleMode(e.target.value)}
                  className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Credit">Credit</option>
                </select>
                <select
                  value={saleStatus}
                  onChange={(e) => setSaleStatus(e.target.value)}
                  className="flex-1 border border-slate-200 rounded-xl px-2 py-2 bg-white"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="submit"
                className="w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold"
              >
                + Save Sale ({saleDisc > 0 ? `-${saleDisc}%` : `₹${Math.round(saleQty * salePrice).toLocaleString('en-IN')}`})
              </button>
            </div>
            {saleMsg && (
              <div className="sm:col-span-2 lg:col-span-4 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                {saleMsg}
              </div>
            )}
          </form>
        )}
      </div>

      {/* Upload Custom CSV */}
      <div className="card p-5 space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900">Upload a Custom CSV File</h3>
          <p className="text-xs text-slate-500">
            Supports POS, Tally, Excel-exported, Shopify or billing CSVs. Attach directly to a saved company or open as a standalone workspace.
          </p>
        </div>

        <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-400 rounded-2xl p-7 text-center cursor-pointer bg-slate-50/60 transition-colors">
          <input
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
            }}
          />
          <UploadCloud className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">{file ? file.name : 'Click to upload a .csv file'}</p>
          <p className="text-xs text-slate-500 mt-1">
            {rowCount > 0 ? `${rowCount} rows detected across ${columns.length} columns` : 'Accepts ₹, Rs., INR, commas & auto-detects columns'}
          </p>
        </label>

        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>}

        {columns.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">Workspace Name</label>
                  <input
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    className="text-sm border border-slate-200 rounded-xl px-3 py-2 w-56"
                  />
                </div>
                {manualCompanies.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">Attach to Company</label>
                    <select
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="">Standalone temporary CSV</option>
                      {manualCompanies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <button
                onClick={commit}
                disabled={busy}
                className="inline-flex items-center gap-1.5 text-sm font-semibold px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {busy ? 'Cleaning & Loading…' : 'Clean, Import & Launch'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              {REQUIRED_FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">{f.label}</label>
                  <select
                    value={mapping[f.key] || ''}
                    onChange={(e) => setMapping({ ...mapping, [f.key]: e.target.value || null })}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                  >
                    <option value="">— Not mapped —</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {preview.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      {columns.slice(0, 8).map((c) => (
                        <th key={c} className="text-left px-3 py-2 font-semibold text-slate-600 whitespace-nowrap">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.map((row, idx) => (
                      <tr key={idx}>
                        {columns.slice(0, 8).map((c) => (
                          <td key={c} className="px-3 py-1.5 text-slate-700 whitespace-nowrap">
                            {row[c]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {quality && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Data Quality Report — Import Successful!
            </p>
            <p>
              Clean rows loaded: <strong>{String(quality.total_rows)}</strong> · Duplicates removed:{' '}
              <strong>{String(quality.duplicates_removed)}</strong> · Missing values handled:{' '}
              <strong>{String(quality.missing_values_imputed)}</strong> · Revenue outliers flagged:{' '}
              <strong>{String(quality.outliers_flagged)}</strong>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
