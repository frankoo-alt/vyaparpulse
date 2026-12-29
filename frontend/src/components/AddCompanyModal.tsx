import { useEffect, useState } from 'react'
import { Building2, Plus, Trash2, X } from 'lucide-react'
import { api } from '../lib/api'
import type { BusinessProfile, CompanyConfig, ExpenseDraft, SkuDraft } from '../types'

interface Props {
  open: boolean
  editingCompany?: CompanyConfig | null
  onClose: () => void
  onSaved: (profile: BusinessProfile) => void
}

const emptySku = (): SkuDraft => ({
  product_name: '',
  category: 'General',
  unit_price: 500,
  unit_cost: 350,
  gst: 12,
  current_stock: 30,
  lead_time_days: 7,
  supplier: 'Primary Supplier',
})

const emptyExpense = (): ExpenseDraft => ({
  expense_head: '',
  amount: 25000,
})

export default function AddCompanyModal({ open, editingCompany, onClose, onSaved }: Props) {
  const [name, setName] = useState('')
  const [sector, setSector] = useState('Retail & FMCG')
  const [city, setCity] = useState('Kochi, Kerala')
  const [tagline, setTagline] = useState('')
  const [skus, setSkus] = useState<SkuDraft[]>([emptySku()])
  const [expenses, setExpenses] = useState<ExpenseDraft[]>([
    { expense_head: 'Rent', amount: 35000 },
    { expense_head: 'Staff Salaries', amount: 65000 },
  ])
  const [starterSales, setStarterSales] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (editingCompany) {
      setName(editingCompany.name)
      setSector(editingCompany.sector)
      setCity(editingCompany.city)
      setTagline(editingCompany.tagline || '')
      setSkus(editingCompany.skus.length ? editingCompany.skus : [emptySku()])
      setExpenses(editingCompany.expenses.length ? editingCompany.expenses : [emptyExpense()])
      setStarterSales(false)
    } else {
      setName('')
      setSector('Retail & FMCG')
      setCity('Kochi, Kerala')
      setTagline('')
      setSkus([emptySku()])
      setExpenses([
        { expense_head: 'Rent', amount: 35000 },
        { expense_head: 'Staff Salaries', amount: 65000 },
      ])
      setStarterSales(false)
    }
  }, [open, editingCompany])

  if (!open) return null

  const updateSku = (idx: number, patch: Partial<SkuDraft>) =>
    setSkus((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)))

  const updateExp = (idx: number, patch: Partial<ExpenseDraft>) =>
    setExpenses((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)))

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Please enter a company name.')
      return
    }
    const cleanSkus = skus.filter((s) => s.product_name.trim())
    const cleanExp = expenses.filter((e) => e.expense_head.trim() && e.amount > 0)
    setSaving(true)
    setError('')
    try {
      const res = await api.saveCompany({
        id: editingCompany?.id,
        name: name.trim(),
        sector: sector.trim() || 'MSME Business',
        city: city.trim() || 'India',
        tagline: tagline.trim(),
        skus: cleanSkus,
        expenses: cleanExp,
        generate_starter_sales: starterSales,
      })
      onSaved(res.profile)
      onClose()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-emerald-600 text-white">
              <Building2 className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {editingCompany ? `Edit ${editingCompany.name}` : 'Add Company Manually'}
              </h3>
              <p className="text-xs text-slate-500">
                Enter business details, products/SKUs & monthly expenses in Indian Rupees (₹)
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* Company Profile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Malabar Spice Traders"
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sector / Industry</label>
              <input
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Retail, Manufacturing, D2C, Wholesale..."
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City, State</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Kochi, Kerala"
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Description / Notes</label>
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Optional summary shown in header"
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          {/* Products / SKUs */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Products / SKUs (INR ₹)</h4>
                <p className="text-xs text-slate-500">Add the items you sell along with cost, stock & lead time</p>
              </div>
              <button
                type="button"
                onClick={() => setSkus((p) => [...p, emptySku()])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" /> Add Product
              </button>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 px-2 text-left font-semibold min-w-[160px]">Product Name</th>
                    <th className="py-2 px-2 text-left font-semibold min-w-[110px]">Category</th>
                    <th className="py-2 px-2 text-right font-semibold w-24">Price (₹)</th>
                    <th className="py-2 px-2 text-right font-semibold w-24">Cost (₹)</th>
                    <th className="py-2 px-2 text-right font-semibold w-20">Stock</th>
                    <th className="py-2 px-2 text-right font-semibold w-20">Lead (d)</th>
                    <th className="py-2 px-2 text-right font-semibold w-16">GST %</th>
                    <th className="py-2 px-2 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {skus.map((s, idx) => (
                    <tr key={idx}>
                      <td className="p-1.5">
                        <input
                          value={s.product_name}
                          onChange={(e) => updateSku(idx, { product_name: e.target.value })}
                          placeholder="Product name"
                          className="w-full border border-slate-200 rounded-lg px-2 py-1.5"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          value={s.category}
                          onChange={(e) => updateSku(idx, { category: e.target.value })}
                          className="w-full border border-slate-200 rounded-lg px-2 py-1.5"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={s.unit_price}
                          onChange={(e) => updateSku(idx, { unit_price: Number(e.target.value) })}
                          className="w-full text-right border border-slate-200 rounded-lg px-2 py-1.5 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={s.unit_cost}
                          onChange={(e) => updateSku(idx, { unit_cost: Number(e.target.value) })}
                          className="w-full text-right border border-slate-200 rounded-lg px-2 py-1.5 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={s.current_stock}
                          onChange={(e) => updateSku(idx, { current_stock: Number(e.target.value) })}
                          className="w-full text-right border border-slate-200 rounded-lg px-2 py-1.5 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={s.lead_time_days}
                          onChange={(e) => updateSku(idx, { lead_time_days: Number(e.target.value) })}
                          className="w-full text-right border border-slate-200 rounded-lg px-2 py-1.5 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={s.gst}
                          onChange={(e) => updateSku(idx, { gst: Number(e.target.value) })}
                          className="w-full text-right border border-slate-200 rounded-lg px-2 py-1.5 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => setSkus((p) => p.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Monthly Operating Expenses */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Monthly Operating Expenses (INR ₹)</h4>
                <p className="text-xs text-slate-500">Used to estimate net profit & OpEx breakdown</p>
              </div>
              <button
                type="button"
                onClick={() => setExpenses((p) => [...p, emptyExpense()])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl"
              >
                <Plus className="w-3.5 h-3.5" /> Add Expense
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {expenses.map((e, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                  <input
                    value={e.expense_head}
                    onChange={(ev) => updateExp(idx, { expense_head: ev.target.value })}
                    placeholder="e.g., Rent, Salaries"
                    className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    value={e.amount}
                    onChange={(ev) => updateExp(idx, { amount: Number(ev.target.value) })}
                    className="w-28 text-xs text-right bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setExpenses((p) => p.filter((_, i) => i !== idx))}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {!editingCompany && (
            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={starterSales}
                onChange={(e) => setStarterSales(e.target.checked)}
                className="mt-0.5 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <p className="font-semibold text-emerald-900">
                  Optional: Generate 120-day starter sales history from my products
                </p>
                <p className="text-emerald-800/80 mt-0.5">
                  Leave unchecked to start completely blank and enter real sales manually or upload a CSV inside Data Hub.
                </p>
              </div>
            </label>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-2.5 bg-slate-50/70">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            {saving ? 'Saving…' : editingCompany ? 'Save Changes' : 'Create Company Workspace'}
          </button>
        </div>
      </div>
    </div>
  )
}
