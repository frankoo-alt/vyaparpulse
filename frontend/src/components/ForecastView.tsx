import { useEffect, useState } from 'react'
import { Award, CalendarClock, Sparkles, TrendingUp } from 'lucide-react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../lib/api'
import { cx, fmtINR, fmtShortDate } from '../lib/format'
import type { ForecastResponse } from '../types'

interface Props {
  businessId: string
}

export default function ForecastView({ businessId }: Props) {
  const [horizon, setHorizon] = useState(30)
  const [category, setCategory] = useState('ALL')
  const [sku, setSku] = useState('ALL')
  const [data, setData] = useState<ForecastResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .forecast(businessId, horizon, category, sku)
      .then((res) => {
        if (!active) return
        if (res.error) setError(res.error)
        else setData(res)
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [businessId, horizon, category, sku])

  const filteredSkus =
    data?.available_skus.filter((s) => category === 'ALL' || s.category === category) || []

  const chartData = (data?.series || []).map((pt) => ({
    ...pt,
    band: pt.lower !== null && pt.upper !== null ? [pt.lower, pt.upper] : null,
  }))

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">Forecast Horizon</label>
            <div className="inline-flex bg-slate-100 rounded-xl p-1 gap-1">
              {[30, 60, 90].map((h) => (
                <button
                  key={h}
                  onClick={() => setHorizon(h)}
                  className={cx(
                    'px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors',
                    horizon === h ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  {h} Days
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setSku('ALL')
              }}
              className="text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="ALL">All Categories</option>
              {data?.available_categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">SKU Drill-Down</label>
            <select
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2 max-w-[220px] focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <option value="ALL">All SKUs</option>
              {filteredSkus.map((s) => (
                <option key={s.sku} value={s.sku}>
                  {s.product_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {data && (
          <div className="inline-flex items-center gap-2 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-xl font-semibold">
            <Award className="w-4 h-4 text-emerald-600" />
            Winner: {data.winner_model.name} (MAPE {data.winner_model.mape}%)
          </div>
        )}
      </div>

      {loading && (
        <div className="card p-12 text-center text-sm text-slate-500">
          Backtesting 4 statistical & ML forecasting models on historical sales…
        </div>
      )}

      {error && !loading && (
        <div className="card p-8 text-center text-sm text-rose-600">{error}</div>
      )}

      {data && !loading && !error && (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Projected {horizon}d Revenue</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{fmtINR(data.summary.projected_revenue)}</p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">Avg {fmtINR(data.summary.projected_daily_avg, false)} / day</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">vs Prior {horizon} Days</p>
              <p
                className={cx(
                  'text-2xl font-bold mt-1 tabular-nums inline-flex items-center gap-1',
                  data.summary.growth_vs_recent_pct >= 0 ? 'text-emerald-600' : 'text-rose-600',
                )}
              >
                <TrendingUp className="w-5 h-5" />
                {data.summary.growth_vs_recent_pct > 0 ? '+' : ''}
                {data.summary.growth_vs_recent_pct}%
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">Prior: {fmtINR(data.summary.recent_period_revenue)}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Best Holdout Accuracy</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {Math.max(0, 100 - data.summary.best_mape).toFixed(1)}%
              </p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">MAPE {data.summary.best_mape}% (lower is better)</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Indian Festival Demand Lift</p>
              <p className="text-2xl font-bold text-amber-600 mt-1 tabular-nums inline-flex items-center gap-1">
                <CalendarClock className="w-5 h-5" />+{data.summary.festival_lift_pct}%
              </p>
              <p className="text-xs text-slate-500 mt-1">Observed during Diwali, Navratri & wedding peaks</p>
            </div>
          </div>

          {/* Forecast Chart */}
          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Actuals vs {horizon}-Day Demand Forecast (90% Confidence Band)
                </h3>
                <p className="text-xs text-slate-500">{data.explainability}</p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-0.5 bg-slate-200 inline-block" /> Actual
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-0.5 inline-block border-dashed border-t-2 border-cyan-400" /> Forecast
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-3 rounded bg-cyan-400/20 border border-cyan-400/40 inline-block" /> 90% CI
                </span>
              </div>
            </div>
            <div className="h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={fmtShortDate}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={30}
                  />
                  <YAxis
                    tickFormatter={(v) => fmtINR(v)}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={72}
                  />
                  <Tooltip
                    labelFormatter={(l, payload) => {
                      const fest = payload?.[0]?.payload?.festival
                      return `${fmtShortDate(String(l))}${fest ? ` · ${fest}` : ''}`
                    }}
                    formatter={(val: unknown, name: string) => {
                      if (name === 'band' && Array.isArray(val)) {
                        return [`${fmtINR(val[0], false)} – ${fmtINR(val[1], false)}`, '90% Range']
                      }
                      if (typeof val === 'number') {
                        return [fmtINR(val, false), name === 'actual' ? 'Actual Sales' : 'Forecast']
                      }
                      return ['—', name]
                    }}
                    contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="band" fill="#22d3ee" stroke="none" fillOpacity={0.18} />
                  <Line type="monotone" dataKey="actual" stroke="#e2e8f0" strokeWidth={2} dot={false} connectNulls={false} />
                  <Line
                    type="monotone"
                    dataKey="forecast"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                    dot={false}
                    connectNulls={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Model Comparison Table */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">Transparent Model Backtest Comparison</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Every model is tested out-of-sample before generating your forecast. VyaparPulse automatically selects the lowest-MAPE winner.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Model</th>
                    <th className="py-2 px-3 font-semibold">Approach</th>
                    <th className="py-2 px-3 font-semibold text-right">MAPE</th>
                    <th className="py-2 px-3 font-semibold text-right">RMSE</th>
                    <th className="py-2 pl-3 font-semibold text-right">MAE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.model_comparison.map((m, idx) => (
                    <tr key={m.id} className={idx === 0 ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}>
                      <td className="py-3 pr-3 font-semibold text-slate-900 flex items-center gap-2">
                        {m.name}
                        {idx === 0 && (
                          <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                            SELECTED
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{m.desc}</td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-slate-900">{m.mape}%</td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-700">{fmtINR(m.rmse, false)}</td>
                      <td className="py-3 pl-3 text-right tabular-nums text-slate-700">{fmtINR(m.mae, false)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
