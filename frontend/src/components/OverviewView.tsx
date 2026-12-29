import { useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Download,
  IndianRupee,
  Info,
  PackageX,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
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
import { cx, fmtINR, fmtPct, fmtShortDate } from '../lib/format'
import type { ActionItem, OverviewResponse, TabKey } from '../types'

interface Props {
  data: OverviewResponse
  businessId: string
  days: number
  onNavigate: (tab: TabKey) => void
}

const COLORS = ['#22d3ee', '#818cf8', '#f59e0b', '#38bdf8', '#f472b6', '#2dd4bf']

function KpiCard({
  title,
  value,
  delta,
  deltaLabel,
  sub,
  icon: Icon,
  tone = 'emerald',
}: {
  title: string
  value: string
  delta?: number
  deltaLabel?: string
  sub?: string
  icon: React.ComponentType<{ className?: string }>
  tone?: 'emerald' | 'amber' | 'rose' | 'slate'
}) {
  const positive = (delta ?? 0) >= 0
  const iconTone = {
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
    slate: 'bg-slate-100 text-slate-700',
  }[tone]

  return (
    <div className="card p-5 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <span className={cx('p-2 rounded-xl', iconTone)}>
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900 tabular-nums tracking-tight">{value}</p>
        <div className="mt-1.5 flex items-center gap-2 text-xs">
          {delta !== undefined && (
            <span
              className={cx(
                'inline-flex items-center gap-0.5 font-semibold px-1.5 py-0.5 rounded-md tabular-nums',
                positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
              )}
            >
              {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {fmtPct(Math.abs(delta))}
            </span>
          )}
          <span className="text-slate-500">{deltaLabel || sub || 'vs previous period'}</span>
        </div>
      </div>
    </div>
  )
}

function ActionCard({
  action,
  onNavigate,
}: {
  action: ActionItem
  onNavigate: (tab: TabKey) => void
}) {
  const [open, setOpen] = useState(false)
  const badgeStyle =
    action.priority === 'High'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : action.priority === 'Medium'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-sky-50 text-sky-700 border-sky-200'

  return (
    <div className="border border-slate-200/80 rounded-xl p-4 bg-white hover:border-emerald-300/80 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className={cx('text-[11px] font-semibold px-2 py-0.5 rounded-full border', badgeStyle)}>
            {action.priority}
          </span>
          <span className="text-[11px] font-medium text-slate-500">{action.category}</span>
        </div>
        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full tabular-nums">
          {action.impact_label}
        </span>
      </div>
      <h4 className="text-sm font-semibold text-slate-900">{action.title}</h4>
      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{action.detail}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => setOpen(!open)}
          className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 font-medium"
        >
          <Info className="w-3.5 h-3.5" />
          {open ? 'Hide math' : 'Show how computed'}
        </button>
        <button
          onClick={() => onNavigate(action.target_tab)}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
        >
          {action.cta}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
      {open && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-100 text-[11px] text-slate-600 bg-slate-50 rounded-lg p-2.5 font-mono">
          {action.how_computed}
        </div>
      )}
    </div>
  )
}

export default function OverviewView({ data, businessId, days, onNavigate }: Props) {
  const { kpis } = data
  const scoreColor =
    kpis.health_score >= 75 ? 'text-emerald-600' : kpis.health_score >= 55 ? 'text-amber-600' : 'text-rose-600'

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Net Revenue"
          value={fmtINR(kpis.revenue)}
          delta={kpis.revenue_delta}
          icon={IndianRupee}
          tone="emerald"
        />
        <KpiCard
          title="Gross Profit"
          value={fmtINR(kpis.gross_profit)}
          delta={kpis.gross_profit_delta}
          deltaLabel={`Margin ${kpis.gross_margin_pct}%`}
          icon={TrendingUp}
          tone="emerald"
        />
        <KpiCard
          title="Orders & AOV"
          value={kpis.orders.toLocaleString('en-IN')}
          delta={kpis.orders_delta}
          deltaLabel={`AOV ${fmtINR(kpis.aov, false)}`}
          icon={ShoppingBag}
          tone="slate"
        />
        <KpiCard
          title="Overdue Receivables"
          value={fmtINR(kpis.overdue_receivables)}
          sub={`Total unpaid ${fmtINR(kpis.total_receivables)}`}
          icon={Banknote}
          tone={kpis.overdue_receivables > kpis.revenue * 0.08 ? 'rose' : 'amber'}
        />
      </div>

      {/* Main Chart + Health Score */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Revenue & Gross Profit Trend</h3>
              <p className="text-xs text-slate-500">
                {fmtShortDate(data.period.start)} – {fmtShortDate(data.period.end)} · Est. Net Profit{' '}
                <span className="font-semibold text-slate-700">{fmtINR(kpis.net_profit_est)}</span> ({kpis.net_margin_pct}%)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Gross Profit
              </span>
            </div>
          </div>
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenue_series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={fmtShortDate}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tickFormatter={(v) => fmtINR(v)}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  width={72}
                />
                <Tooltip
                  labelFormatter={(l) => `Period of ${fmtShortDate(String(l))}`}
                  formatter={(val: number, name: string) => [
                    fmtINR(val, false),
                    name === 'revenue' ? 'Revenue' : 'Gross Profit',
                  ]}
                  contentStyle={{ borderRadius: 12, borderColor: 'rgba(34,211,238,0.35)', backgroundColor: '#0a0e18', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#22d3ee" strokeWidth={2.5} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="profit" stroke="#818cf8" strokeWidth={2} fill="url(#profGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Business Health Score Card */}
        <div className="card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">MSME Health Score</h3>
              <Activity className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-2 my-3">
              <span className={cx('text-5xl font-extrabold tabular-nums tracking-tight', scoreColor)}>
                {kpis.health_score}
              </span>
              <span className="text-sm font-medium text-slate-400">/ 100</span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Composite score weighting profitability, growth momentum, inventory balance & cash collections.
            </p>
            <div className="space-y-3">
              {[
                { label: 'Profitability', val: kpis.health_breakdown.profitability, max: 30, color: 'bg-emerald-500' },
                { label: 'Growth Momentum', val: kpis.health_breakdown.growth, max: 20, color: 'bg-sky-500' },
                { label: 'Inventory Health', val: kpis.health_breakdown.inventory, max: 25, color: 'bg-amber-500' },
                { label: 'Cash Collections', val: kpis.health_breakdown.cash_flow, max: 25, color: 'bg-indigo-500' },
              ].map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{b.label}</span>
                    <span className="tabular-nums text-slate-500">
                      {b.val} / {b.max}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={cx('h-full rounded-full transition-all duration-500', b.color)}
                      style={{ width: `${Math.min(100, (b.val / b.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div className="bg-rose-50/70 rounded-xl p-2.5">
              <div className="flex items-center gap-1 text-rose-700 font-semibold">
                <PackageX className="w-3.5 h-3.5" /> Stockout Risk
              </div>
              <p className="text-base font-bold text-rose-900 mt-0.5 tabular-nums">{kpis.stockout_risk_count} SKUs</p>
            </div>
            <div className="bg-amber-50/70 rounded-xl p-2.5">
              <div className="text-amber-700 font-semibold">Locked in Stock</div>
              <p className="text-base font-bold text-amber-900 mt-0.5 tabular-nums">
                {fmtINR(kpis.cash_locked_inventory)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Priority Recommendations */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">Priority Action Recommendations</h3>
              <p className="text-xs text-slate-500">
                Action-first decisions ranked by estimated ₹ impact — click “Show how computed” to verify.
              </p>
            </div>
          </div>
          <a
            href={`/api/export/actions-csv?business_id=${encodeURIComponent(businessId)}&days=${days}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
          >
            <Download className="w-3.5 h-3.5" /> Export Action Plan CSV
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.actions.map((a) => (
            <ActionCard key={a.id} action={a} onNavigate={onNavigate} />
          ))}
        </div>
      </div>

      {/* Category Breakdown + Anomaly Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5 xl:col-span-2">
          <h3 className="text-base font-bold text-slate-900 mb-1">Revenue by Category</h3>
          <p className="text-xs text-slate-500 mb-4">Compare top-line contribution alongside gross margin %</p>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categories} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => fmtINR(v)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={120}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: number, _n, item) => [
                    `${fmtINR(v, false)} · Margin ${item.payload.margin_pct}%`,
                    'Revenue',
                  ]}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="revenue" radius={[0, 8, 8, 0]} barSize={20}>
                  {data.categories.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Anomaly Radar</h3>
              <p className="text-xs text-slate-500">IsolationForest daily outlier detection</p>
            </div>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="space-y-2.5 max-h-[245px] overflow-y-auto pr-1">
            {data.anomalies.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No severe anomalies detected in this period.</p>
            ) : (
              data.anomalies.map((an) => (
                <div
                  key={an.date}
                  className={cx(
                    'rounded-xl p-3 border text-xs',
                    an.type === 'Spike'
                      ? 'bg-emerald-50/50 border-emerald-200/80'
                      : 'bg-rose-50/50 border-rose-200/80',
                  )}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-slate-800">{fmtShortDate(an.date)}</span>
                    <span className={an.type === 'Spike' ? 'text-emerald-700' : 'text-rose-700'}>
                      {an.type} ({an.pct_diff > 0 ? '+' : ''}
                      {an.pct_diff}%)
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">
                    {fmtINR(an.revenue, false)} vs avg {fmtINR(an.expected, false)}
                  </p>
                  <p className="text-slate-500 mt-0.5 text-[11px]">{an.reason}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Payment Mix + Top SKUs */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-1">Payment Mode Mix</h3>
          <p className="text-xs text-slate-500 mb-4">UPI vs Cash vs Card vs Credit exposure</p>
          <div className="space-y-3">
            {data.payment_modes.map((p, idx) => {
              const share = (p.revenue / Math.max(kpis.revenue, 1)) * 100
              return (
                <div key={p.payment_mode}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">{p.payment_mode}</span>
                    <span className="tabular-nums text-slate-600">
                      {fmtINR(p.revenue)} ({share.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${share}%`, backgroundColor: COLORS[idx % COLORS.length] }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card p-5 xl:col-span-2 overflow-hidden">
          <h3 className="text-base font-bold text-slate-900 mb-1">Top Revenue SKUs</h3>
          <p className="text-xs text-slate-500 mb-3">Monitor margin % closely so high volume doesn't mask thin profits</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Product</th>
                  <th className="py-2 px-2 font-semibold">Category</th>
                  <th className="py-2 px-2 font-semibold text-right">Units</th>
                  <th className="py-2 px-2 font-semibold text-right">Revenue</th>
                  <th className="py-2 pl-2 font-semibold text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.top_skus.map((s) => (
                  <tr key={s.sku} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{s.product_name}</td>
                    <td className="py-2.5 px-2 text-slate-500">{s.category}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-700">{s.units.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-slate-900">{fmtINR(s.revenue)}</td>
                    <td className="py-2.5 pl-2 text-right tabular-nums">
                      <span
                        className={cx(
                          'px-2 py-0.5 rounded-full font-semibold',
                          s.margin_pct >= 28
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.margin_pct >= 18
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700',
                        )}
                      >
                        {s.margin_pct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
