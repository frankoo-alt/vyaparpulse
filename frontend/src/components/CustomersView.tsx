import { useEffect, useState } from 'react'
import { Repeat, ShoppingCart, UserCheck, Users } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../lib/api'
import { cx, fmtINR } from '../lib/format'
import type { CustomersResponse } from '../types'

interface Props {
  businessId: string
}

const SEG_COLORS: Record<string, string> = {
  Champions: '#059669',
  Loyal: '#0ea5e9',
  'Potential Loyalists': '#6366f1',
  'At Risk': '#f59e0b',
  Hibernating: '#94a3b8',
}

export default function CustomersView({ businessId }: Props) {
  const [data, setData] = useState<CustomersResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .customers(businessId)
      .then((res) => active && setData(res))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [businessId])

  if (loading || !data) {
    return <div className="card p-12 text-center text-sm text-slate-500">Running RFM segmentation, KMeans clustering & basket analysis…</div>
  }

  const { summary } = data

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="flex justify-between items-center">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Customers</p>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.total_customers}</p>
          <p className="text-xs text-slate-500 mt-1">Avg LTV {fmtINR(summary.avg_ltv, false)}</p>
        </div>
        <div className="card p-5">
          <div className="flex justify-between items-center">
            <p className="text-xs font-semibold uppercase text-emerald-700">Champions</p>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{summary.champions_count}</p>
          <p className="text-xs text-slate-500 mt-1">Top RFM tier repeat buyers</p>
        </div>
        <div className="card p-5">
          <div className="flex justify-between items-center">
            <p className="text-xs font-semibold uppercase text-slate-500">Repeat Buyer Rate</p>
            <Repeat className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{summary.repeat_customer_pct}%</p>
          <p className="text-xs text-slate-500 mt-1">2+ historical orders</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-amber-600">At-Risk Revenue</p>
          <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{fmtINR(summary.at_risk_revenue)}</p>
          <p className="text-xs text-slate-500 mt-1">{summary.at_risk_count} loyal buyers going quiet</p>
        </div>
      </div>

      {/* Segment Revenue + New vs Repeat */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-1">Revenue by RFM Segment</h3>
          <p className="text-xs text-slate-500 mb-4">Recency-Frequency-Monetary quintiles paired with KMeans behavioral clusters</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.segments} margin={{ left: 6, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="segment" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => fmtINR(v)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={68} />
                <Tooltip
                  formatter={(v: number, _n, item) => [
                    `${fmtINR(v, false)} (${item.payload.customers} customers · ${item.payload.rev_share_pct}%)`,
                    'Revenue',
                  ]}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="revenue" radius={[8, 8, 0, 0]} barSize={38}>
                  {data.segments.map((s) => (
                    <Cell key={s.segment} fill={SEG_COLORS[s.segment] || '#059669'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-1">New vs Repeat Customer Revenue</h3>
          <p className="text-xs text-slate-500 mb-4">Healthy MSMEs grow repeat revenue faster than acquisition spend</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.new_vs_repeat} margin={{ left: 0, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => fmtINR(v)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={68} />
                <Tooltip
                  formatter={(v: number, n: string) => [fmtINR(v, false), n === 'repeat_rev' ? 'Repeat Revenue' : 'New Customer Revenue']}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="repeat_rev" stackId="1" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.24} strokeWidth={2} />
                <Area type="monotone" dataKey="new_rev" stackId="1" stroke="#818cf8" fill="#818cf8" fillOpacity={0.22} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Churn Watchlist + Bundles */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="card p-5 overflow-hidden">
          <h3 className="text-base font-bold text-slate-900 mb-1">High-Value Churn Watchlist</h3>
          <p className="text-xs text-slate-500 mb-3">Target these customers with a personalised WhatsApp or SMS win-back offer</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-2 font-semibold">Customer</th>
                  <th className="py-2 px-2 font-semibold">Segment</th>
                  <th className="py-2 px-2 font-semibold text-right">Inactive</th>
                  <th className="py-2 px-2 font-semibold text-right">LTV</th>
                  <th className="py-2 pl-2 font-semibold text-right">Churn Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.churn_watchlist.map((c) => (
                  <tr key={c.customer_id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2 font-semibold text-slate-800">{c.customer_name}</td>
                    <td className="py-2.5 px-2">
                      <span
                        className={cx(
                          'text-[11px] font-semibold px-2 py-0.5 rounded-full',
                          c.segment === 'At Risk' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600',
                        )}
                      >
                        {c.segment}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-600">{c.recency_days}d</td>
                    <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-slate-900">{fmtINR(c.lifetime_value, false)}</td>
                    <td className="py-2.5 pl-2 text-right tabular-nums font-bold text-rose-600">{c.churn_risk_pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-1">
            <ShoppingCart className="w-4 h-4 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">Cross-Sell Product Bundles</h3>
          </div>
          <p className="text-xs text-slate-500 mb-3">Market-basket pairs frequently bought together (ranked by Lift)</p>
          <div className="space-y-2.5">
            {data.bundles.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">Not enough multi-item orders for bundle mining.</p>
            ) : (
              data.bundles.map((b, i) => (
                <div key={i} className="border border-slate-200/80 rounded-xl p-3 flex items-center justify-between gap-3 bg-slate-50/40">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      {b.product_a} <span className="text-emerald-600 font-bold">+</span> {b.product_b}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {b.co_orders} co-orders · Attach rate {b.confidence_pct}% · {b.suggested_offer}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full tabular-nums">
                    {b.lift}× Lift
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
