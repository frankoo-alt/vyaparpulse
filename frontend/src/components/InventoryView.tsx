import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Banknote, Download, PackageCheck, ShieldCheck } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../lib/api'
import { cx, fmtINR } from '../lib/format'
import type { InventoryResponse } from '../types'

interface Props {
  businessId: string
}

const STATUS_STYLES: Record<string, string> = {
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
  'Reorder Soon': 'bg-amber-50 text-amber-700 border-amber-200',
  'Dead Stock': 'bg-slate-200 text-slate-700 border-slate-300',
  Overstock: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Healthy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

const BUCKET_COLORS = ['#10b981', '#f59e0b', '#f97316', '#e11d48']

export default function InventoryView({ businessId }: Props) {
  const [data, setData] = useState<InventoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('ALL')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .inventory(businessId)
      .then((res) => {
        if (!active) return
        setData(res)
        const urgent = res.items.filter((i) => i.recommended_order_qty > 0).map((i) => i.sku)
        setSelected(new Set(urgent))
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [businessId])

  const filteredItems = useMemo(() => {
    if (!data) return []
    if (filter === 'ALL') return data.items
    if (filter === 'REORDER') return data.items.filter((i) => i.recommended_order_qty > 0)
    return data.items.filter((i) => i.status === filter)
  }, [data, filter])

  const selectedPoTotal = useMemo(() => {
    if (!data) return 0
    return data.items.filter((i) => selected.has(i.sku)).reduce((acc, i) => acc + i.est_po_cost, 0)
  }, [data, selected])

  const toggleSku = (sku: string) => {
    const next = new Set(selected)
    if (next.has(sku)) next.delete(sku)
    else next.add(sku)
    setSelected(next)
  }

  if (loading || !data) {
    return <div className="card p-12 text-center text-sm text-slate-500">Optimising safety stock, EOQ & receivables aging…</div>
  }

  const { summary, receivables } = data
  const poUrl = `/api/export/po-csv?business_id=${encodeURIComponent(businessId)}${
    selected.size ? `&skus=${encodeURIComponent(Array.from(selected).join(','))}` : ''
  }`

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Inventory Value</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{fmtINR(summary.total_inventory_value)}</p>
          <p className="text-xs text-slate-500 mt-1">{summary.total_skus} active SKUs tracked</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-rose-600">Stockout Risk</p>
          <p className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">{summary.stockout_risk_count} SKUs</p>
          <p className="text-xs text-slate-500 mt-1">~{fmtINR(summary.potential_lost_sales)} sales at risk</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-amber-600">Capital Tied Up</p>
          <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {fmtINR(summary.dead_stock_value + summary.overstock_value)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Dead {fmtINR(summary.dead_stock_value)} · Excess {fmtINR(summary.overstock_value)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-emerald-700">Credit-Readiness Score</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums inline-flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5" />
            {receivables.credit_readiness_score}/100
          </p>
          <p className="text-xs text-slate-500 mt-1">DSO {receivables.dso_days} days · AA-style snapshot</p>
        </div>
      </div>

      {/* Inventory & Reorder Planner Table */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Smart Inventory & Reorder Planner (EOQ)</h3>
            <p className="text-xs text-slate-500">
              Select SKUs below to generate a ready-to-send Purchase Order CSV ({selected.size} selected · Est.{' '}
              <span className="font-semibold text-slate-800">{fmtINR(selectedPoTotal)}</span>)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-slate-100 rounded-xl p-1 gap-1 text-xs">
              {[
                { key: 'ALL', label: 'All' },
                { key: 'REORDER', label: 'Needs Reorder' },
                { key: 'Dead Stock', label: 'Dead Stock' },
                { key: 'Overstock', label: 'Overstock' },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setFilter(t.key)}
                  className={cx(
                    'px-2.5 py-1 rounded-lg font-semibold transition-colors',
                    filter === t.key ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <a
              href={poUrl}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              <Download className="w-3.5 h-3.5" /> Export PO CSV
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-2 pr-2 w-8">PO</th>
                <th className="py-2 pr-3 font-semibold">Product</th>
                <th className="py-2 px-2 font-semibold">Status</th>
                <th className="py-2 px-2 font-semibold text-right">Stock</th>
                <th className="py-2 px-2 font-semibold text-right">Vel / day</th>
                <th className="py-2 px-2 font-semibold text-right">Cover</th>
                <th className="py-2 px-2 font-semibold text-right">Lead Time</th>
                <th className="py-2 px-2 font-semibold text-right">Reorder Pt</th>
                <th className="py-2 px-2 font-semibold text-right">Order Qty</th>
                <th className="py-2 pl-2 font-semibold text-right">Est. PO Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const canOrder = item.recommended_order_qty > 0
                return (
                  <tr key={item.sku} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-2">
                      {canOrder ? (
                        <input
                          type="checkbox"
                          checked={selected.has(item.sku)}
                          onChange={() => toggleSku(item.sku)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      ) : (
                        <PackageCheck className="w-3.5 h-3.5 text-slate-300" />
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-slate-800">{item.product_name}</p>
                      <p className="text-[11px] text-slate-400">
                        {item.sku} · {item.supplier}
                      </p>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className={cx('text-[11px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap', STATUS_STYLES[item.status])}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-700">{item.current_stock}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">{item.daily_velocity}</td>
                    <td
                      className={cx(
                        'py-2.5 px-2 text-right tabular-nums font-semibold',
                        item.days_of_cover <= item.lead_time_days * 1.2 ? 'text-rose-600' : 'text-slate-700',
                      )}
                    >
                      {item.days_of_cover >= 900 ? '900+d' : `${item.days_of_cover}d`}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-500">{item.lead_time_days}d</td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">{item.reorder_point}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums font-bold text-emerald-700">
                      {canOrder ? item.recommended_order_qty : '—'}
                    </td>
                    <td className="py-2.5 pl-2 text-right tabular-nums font-semibold text-slate-800">
                      {canOrder ? fmtINR(item.est_po_cost, false) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Working Capital & Delayed Receivables Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">Receivables Aging</h3>
              <p className="text-xs text-slate-500">Total unpaid: {fmtINR(receivables.total_receivables)}</p>
            </div>
            <Banknote className="w-4 h-4 text-rose-500" />
          </div>
          <div className="h-[220px] mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={receivables.aging_buckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => fmtINR(v)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={66} />
                <Tooltip
                  formatter={(v: number, _n, item) => [`${fmtINR(v, false)} (${item.payload.count} invoices)`, 'Amount']}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} barSize={36}>
                  {receivables.aging_buckets.map((_, idx) => (
                    <Cell key={idx} fill={BUCKET_COLORS[idx % BUCKET_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 p-3 rounded-xl bg-rose-50/70 border border-rose-200/60 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p className="text-rose-900">
              <span className="font-bold">{fmtINR(receivables.overdue_30_plus)}</span> ({receivables.overdue_share_pct}% of credit book) is overdue past 30 days.
            </p>
          </div>
        </div>

        <div className="card p-5 xl:col-span-2 overflow-hidden">
          <h3 className="text-base font-bold text-slate-900 mb-1">Top Overdue Invoices to Follow Up</h3>
          <p className="text-xs text-slate-500 mb-3">Send UPI payment links or schedule reminders starting with the oldest balances</p>
          {receivables.top_overdue_invoices.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">Zero overdue credit invoices — cash collection looks healthy!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Invoice</th>
                    <th className="py-2 px-2 font-semibold">Customer</th>
                    <th className="py-2 px-2 font-semibold">Date</th>
                    <th className="py-2 px-2 font-semibold text-right">Age</th>
                    <th className="py-2 px-2 font-semibold">Status</th>
                    <th className="py-2 pl-2 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {receivables.top_overdue_invoices.map((inv) => (
                    <tr key={inv.order_id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 pr-3 font-mono text-[11px] font-semibold text-slate-700">{inv.order_id}</td>
                      <td className="py-2.5 px-2 font-medium text-slate-800">{inv.customer_name}</td>
                      <td className="py-2.5 px-2 text-slate-500">{inv.date}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-rose-600">{inv.age_days}d</td>
                      <td className="py-2.5 px-2">
                        <span
                          className={cx(
                            'text-[11px] font-semibold px-2 py-0.5 rounded-full',
                            inv.payment_status === 'Overdue' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700',
                          )}
                        >
                          {inv.payment_status}
                        </span>
                      </td>
                      <td className="py-2.5 pl-2 text-right tabular-nums font-bold text-slate-900">{fmtINR(inv.amount, false)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
