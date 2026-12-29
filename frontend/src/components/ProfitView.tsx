import { useEffect, useState } from 'react'
import { RotateCcw, SlidersHorizontal, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { api } from '../lib/api'
import { cx, fmtINR } from '../lib/format'
import type { ProfitabilityResponse, WhatIfResponse } from '../types'

interface Props {
  businessId: string
  days: number
}

const QUAD_COLORS: Record<string, string> = {
  Stars: '#059669',
  'Margin Traps': '#e11d48',
  'Hidden Gems': '#0ea5e9',
  'Slow Earners': '#94a3b8',
}

export default function ProfitView({ businessId, days }: Props) {
  const [data, setData] = useState<ProfitabilityResponse | null>(null)
  const [sim, setSim] = useState<WhatIfResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const [pricePct, setPricePct] = useState(0)
  const [discPct, setDiscPct] = useState(0)
  const [mktPct, setMktPct] = useState(0)
  const [restockPct, setRestockPct] = useState(50)
  const [collectPct, setCollectPct] = useState(40)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .profitability(businessId, days)
      .then((res) => active && setData(res))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [businessId, days])

  useEffect(() => {
    const t = setTimeout(() => {
      api
        .whatIf({
          business_id: businessId,
          days,
          price_change_pct: pricePct,
          discount_change_pct: discPct,
          marketing_boost_pct: mktPct,
          restock_budget_pct: restockPct,
          collection_recovery_pct: collectPct,
        })
        .then(setSim)
        .catch(() => {})
    }, 140)
    return () => clearTimeout(t)
  }, [businessId, days, pricePct, discPct, mktPct, restockPct, collectPct])

  if (loading || !data) {
    return <div className="card p-12 text-center text-sm text-slate-500">Analysing SKU margins, expense leakage & profit scenarios…</div>
  }

  const reset = () => {
    setPricePct(0)
    setDiscPct(0)
    setMktPct(0)
    setRestockPct(50)
    setCollectPct(40)
  }

  const compareChart = sim
    ? [
        { metric: 'Revenue', Baseline: sim.baseline.revenue, Simulated: sim.projected.revenue },
        { metric: 'Gross Profit', Baseline: sim.baseline.gross_profit, Simulated: sim.projected.gross_profit },
        { metric: 'Net Profit', Baseline: sim.baseline.net_profit, Simulated: sim.projected.net_profit },
      ]
    : []

  return (
    <div className="space-y-6">
      {/* Interactive What-If Simulator */}
      <div className="card p-5 border-emerald-200/70 bg-gradient-to-br from-white to-emerald-50/30">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-600 text-white">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">Interactive “What-If” Decision Simulator</h3>
              <p className="text-xs text-slate-500">
                Test pricing, discounting, restocking & collection decisions before spending a single rupee.
              </p>
            </div>
          </div>
          <button
            onClick={reset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Sliders
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-5 space-y-4">
            {[
              { label: 'Average Selling Price Change', val: pricePct, set: setPricePct, min: -10, max: 15, unit: '%' },
              { label: 'Extra Discount Offered', val: discPct, set: setDiscPct, min: -5, max: 15, unit: '%' },
              { label: 'Marketing / Festive Ad Boost', val: mktPct, set: setMktPct, min: 0, max: 60, unit: '%' },
              { label: 'Restock Budget (Stockout Recovery)', val: restockPct, set: setRestockPct, min: 0, max: 100, unit: '%' },
              { label: 'Overdue Invoice Recovery Target', val: collectPct, set: setCollectPct, min: 0, max: 100, unit: '%' },
            ].map((s) => (
              <div key={s.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{s.label}</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {s.val > 0 ? '+' : ''}
                    {s.val}
                    {s.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={1}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="xl:col-span-7 space-y-4">
            {sim && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">Projected Revenue</p>
                    <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{fmtINR(sim.projected.revenue)}</p>
                    <p className={cx('text-xs font-semibold mt-0.5 tabular-nums', sim.deltas.revenue_diff >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                      {sim.deltas.revenue_diff >= 0 ? '+' : ''}
                      {fmtINR(sim.deltas.revenue_diff)} ({sim.deltas.revenue_pct > 0 ? '+' : ''}
                      {sim.deltas.revenue_pct}%)
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">Projected Net Profit</p>
                    <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">{fmtINR(sim.projected.net_profit)}</p>
                    <p className={cx('text-xs font-semibold mt-0.5 tabular-nums', sim.deltas.net_profit_diff >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                      {sim.deltas.net_profit_diff >= 0 ? '+' : ''}
                      {fmtINR(sim.deltas.net_profit_diff)} ({sim.projected.net_margin_pct}% margin)
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">Cash Unlocked</p>
                    <p className="text-xl font-bold text-sky-700 mt-1 tabular-nums">
                      {fmtINR(sim.projected.cash_freed_from_overdue)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      +{fmtINR(sim.projected.stockout_sales_recovered)} stockouts saved
                    </p>
                  </div>
                </div>

                <div className="h-[200px] bg-white rounded-xl border border-slate-200 p-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareChart} barGap={8}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <YAxis tickFormatter={(v) => fmtINR(v)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={68} />
                      <Tooltip formatter={(v: number) => fmtINR(v, false)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                      <Bar dataKey="Baseline" fill="#475569" radius={[6, 6, 0, 0]} barSize={28} />
                      <Bar dataKey="Simulated" fill="#22d3ee" radius={[6, 6, 0, 0]} barSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  {sim.assumptions}
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Profitability Bridge + Expense Heads */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5 xl:col-span-2">
          <h3 className="text-base font-bold text-slate-900 mb-1">P&L Profit Bridge (Est.)</h3>
          <p className="text-xs text-slate-500 mb-4">
            Gross sales down to net profit after discounts ({fmtINR(data.summary.total_discounts)}), COGS, and operating expenses.
          </p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.waterfall} margin={{ left: 6, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => fmtINR(v)} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={72} />
                <ReferenceLine y={0} stroke="#94a3b8" />
                <Tooltip formatter={(v: number) => fmtINR(v, false)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="amount" radius={[6, 6, 6, 6]} barSize={38}>
                  {data.waterfall.map((w, i) => (
                    <Cell
                      key={i}
                      fill={
                        w.type === 'negative'
                          ? '#f43f5e'
                          : w.type === 'final'
                            ? w.amount >= 0
                              ? '#22d3ee'
                              : '#fb7185'
                            : w.type === 'subtotal'
                              ? '#818cf8'
                              : '#64748b'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-1">Operating Expense Heads</h3>
          <p className="text-xs text-slate-500 mb-4">Total OpEx: {fmtINR(data.summary.total_opex)}</p>
          <div className="space-y-3">
            {data.expense_breakdown.map((e) => {
              const pct = (e.amount / Math.max(data.summary.total_opex, 1)) * 100
              return (
                <div key={e.expense_head}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{e.expense_head}</span>
                    <span className="tabular-nums font-semibold text-slate-800">
                      {fmtINR(e.amount)} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Margin vs Revenue Quadrant */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">SKU Revenue vs Margin Quadrant</h3>
            <p className="text-xs text-slate-500">
              Spotting <span className="font-semibold text-rose-600">Margin Traps</span> (high sales, low margin) vs{' '}
              <span className="font-semibold text-sky-600">Hidden Gems</span> (high margin, low volume).
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            {Object.entries(QUAD_COLORS).map(([label, col]) => (
              <span key={label} className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: col }} /> {label}
              </span>
            ))}
          </div>
        </div>
        <div className="h-[310px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                dataKey="revenue"
                name="Revenue"
                tickFormatter={(v) => fmtINR(v)}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis
                type="number"
                dataKey="margin_pct"
                name="Margin %"
                unit="%"
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <ZAxis type="number" dataKey="units" range={[70, 380]} />
              <ReferenceLine x={data.medians.revenue} stroke="#94a3b8" strokeDasharray="4 4" />
              <ReferenceLine y={data.medians.margin_pct} stroke="#94a3b8" strokeDasharray="4 4" />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(val: number, name: string) =>
                  name === 'Revenue' ? fmtINR(val, false) : `${val}%`
                }
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const p = payload[0].payload
                  return (
                    <div className="bg-white border border-slate-200 rounded-xl shadow-md p-3 text-xs">
                      <p className="font-bold text-slate-900">{p.product_name}</p>
                      <p className="text-slate-500 mb-1">
                        {p.category} · <span className="font-semibold">{p.quadrant}</span>
                      </p>
                      <p>Revenue: {fmtINR(p.revenue, false)}</p>
                      <p>Margin: {p.margin_pct}% · Units: {p.units}</p>
                    </div>
                  )
                }}
              />
              <Scatter data={data.sku_quadrant}>
                {data.sku_quadrant.map((s) => (
                  <Cell key={s.sku} fill={QUAD_COLORS[s.quadrant] || '#059669'} fillOpacity={0.85} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
