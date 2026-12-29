import { ArrowRight, Bot, ChevronsRight, Database, Play, Plus, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react'
import type { TabKey } from '../types'

interface Props {
  onEnterApp: (tab?: TabKey) => void
  onAddCompany: () => void
  demoRevenue?: string
  demoHealth?: number
  demoOverdue?: string
}

const WEEK_BARS = [
  { day: 'Mon', h: 52, active: false },
  { day: 'Tue', h: 66, active: false },
  { day: 'Wed', h: 60, active: false },
  { day: 'Thu', h: 74, active: false },
  { day: 'Fri', h: 98, active: true },
  { day: 'Sat', h: 86, active: false },
]

export default function RelayLanding({
  onEnterApp,
  onAddCompany,
  demoRevenue = '₹1.52 Cr',
  demoHealth = 62,
  demoOverdue = '₹21.90 L',
}: Props) {
  const gaugeRadius = 56
  const gaugeCirc = 2 * Math.PI * gaugeRadius
  const gaugeOffset = gaugeCirc * (1 - demoHealth / 100)

  return (
    <div className="relative min-h-screen bg-[#05070e] text-[#f3f6fb] overflow-x-hidden">
      {/* Continuous glowing cyan-to-indigo fiber-optic light stream threading behind every section */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 2400"
        preserveAspectRatio="none"
        className="pointer-events-none fixed inset-0 w-full h-full opacity-55 ribbon-glow z-0"
      >
        <defs>
          <linearGradient id="vpRibbon1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.0" />
            <stop offset="28%" stopColor="#22d3ee" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#6366f1" stopOpacity="0.7" />
            <stop offset="85%" stopColor="#22d3ee" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="vpRibbon2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.0" />
            <stop offset="40%" stopColor="#22d3ee" stopOpacity="0.45" />
            <stop offset="75%" stopColor="#6366f1" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d="M -120 260 C 320 120, 680 560, 1220 340 C 1580 180, 1180 960, 420 1120 C -60 1220, 260 1680, 960 1760 C 1420 1810, 1520 2180, 1100 2380"
          fill="none"
          stroke="url(#vpRibbon1)"
          strokeWidth="2.4"
        />
        <path
          d="M 1520 180 C 1100 420, 740 180, 280 580 C -140 940, 660 1240, 1260 1380 C 1540 1445, 920 1980, 160 2200"
          fill="none"
          stroke="url(#vpRibbon2)"
          strokeWidth="1.4"
        />
        <path
          d="M -60 320 C 360 180, 700 610, 1240 390 C 1540 260, 1200 1000, 460 1160"
          fill="none"
          stroke="#22d3ee"
          strokeOpacity="0.18"
          strokeWidth="1"
        />
      </svg>

      {/* Subtle ambient glow blooms */}
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[620px] h-[420px] bg-cyan-500/12 rounded-full blur-[130px] z-0" />
      <div className="pointer-events-none fixed top-1/2 -right-40 w-[560px] h-[560px] bg-indigo-500/12 rounded-full blur-[150px] z-0" />

      {/* Sticky Minimal Topbar */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#05070e]/70 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-cyan-400 text-[#041016] flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.45)]">
              <ChevronsRight className="w-5 h-5 stroke-[2.6]" />
            </span>
            <span className="text-base font-extrabold tracking-tight">VyaparPulse</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#daily" className="hover:text-white transition-colors">Daily View</a>
            <a href="#assistants" className="hover:text-white transition-colors">AI Assistants</a>
            <button onClick={() => onEnterApp('data')} className="hover:text-white transition-colors">Data Hub</button>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-2 font-mono text-[11px] px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
              offline engine live
            </span>
            <button
              onClick={() => onEnterApp('overview')}
              className="px-4 py-2 rounded-full bg-cyan-400 hover:bg-cyan-300 text-[#041016] text-xs font-bold transition-all shadow-[0_0_24px_rgba(34,211,238,0.3)]"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Split Asymmetric Hero */}
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] px-3.5 py-1.5 rounded-full border border-cyan-400/25 bg-cyan-400/[0.06] text-cyan-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              demo client live / INR ₹ native / 4 AI assistants
            </span>

            <h1 className="text-5xl sm:text-6xl font-bold tracking-[-0.035em] leading-[1.03]">
              The decisions run{' '}
              <span className="font-editorial text-cyan-300 font-normal text-[1.12em]">themselves.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-400 max-w-xl leading-relaxed">
              An AI-enabled Decision Intelligence OS that transforms raw Indian MSME sales, inventory, and
              receivables into festival-aware forecasts, EOQ reorders, and zero-hallucination guidance.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onEnterApp('overview')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-cyan-400 hover:bg-cyan-300 text-[#041016] text-sm font-bold transition-all shadow-[0_0_28px_rgba(34,211,238,0.35)]"
              >
                Explore Demo Client
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onAddCompany}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-slate-100 text-sm font-semibold transition-all"
              >
                <Plus className="w-4 h-4 text-cyan-300" />
                Add Your Company
              </button>
            </div>

            <p className="font-mono text-[11px] text-slate-500 pt-1">
              100% offline deterministic  /  no API keys required  /  manual entry &amp; CSV ready
            </p>
          </div>

          {/* 3D-Tilted Translucent Glass Workflow Window */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="hero-tilt-window w-full max-w-[540px] rounded-[22px] border border-white/[0.12] bg-[#0b101d]/80 backdrop-blur-xl shadow-[0_30px_80px_rgba(0,0,0,0.65),0_0_60px_rgba(34,211,238,0.12)] overflow-hidden">
              {/* Window Topbar */}
              <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between font-mono text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/80" />
                  <span className="text-slate-200 font-semibold">Demo Client pipeline</span>
                </div>
                <span>4 engines / 1 branch</span>
                <span className="text-cyan-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" /> running
                </span>
              </div>

              {/* Node Graph */}
              <div className="p-5 space-y-4">
                <div className="rounded-xl border border-white/[0.1] bg-white/[0.03] p-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white">Sales &amp; CSV ingested</p>
                    <p className="font-mono text-[10px] text-slate-400">demo_client · INR ₹ · 18m ledger</p>
                  </div>
                  <span className="font-mono text-[10px] text-cyan-300 bg-cyan-400/10 px-2 py-0.5 rounded-full border border-cyan-400/20">
                    cleaned
                  </span>
                </div>

                {/* Branch Pills */}
                <div className="flex justify-center gap-16 font-mono text-[10px] text-slate-400 relative">
                  <span className="px-2 py-0.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">forecast</span>
                  <span className="px-2 py-0.5 rounded-full border border-indigo-400/30 bg-indigo-400/10 text-indigo-300">inventory</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/[0.09] bg-white/[0.025] p-3">
                    <p className="text-xs font-semibold text-white">Holt-Winters ETS</p>
                    <p className="font-mono text-[10px] text-slate-400 mt-0.5">MAPE 18.7% · 30d CI</p>
                  </div>
                  <div className="rounded-xl border border-white/[0.09] bg-white/[0.025] p-3">
                    <p className="text-xs font-semibold text-white">EOQ &amp; Aging Check</p>
                    <p className="font-mono text-[10px] text-slate-400 mt-0.5">11 risks · {demoOverdue}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-cyan-400/30 bg-cyan-400/[0.06] p-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white">Ask Vyapar AI Assistants</p>
                    <p className="font-mono text-[10px] text-cyan-300">zero hallucination · 4 personas ready</p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-300">• 18 ms</span>
                </div>

                {/* Inline Monospace Last Runs Table */}
                <div className="pt-2 border-t border-white/[0.07]">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500 mb-2">last runs</p>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    {[
                      { name: 'overview_kpi_sync', time: '09:42:11', dur: '142 ms' },
                      { name: 'isolation_forest_anomalies', time: '09:42:12', dur: '284 ms' },
                      { name: 'market_basket_lift_scan', time: '09:42:14', dur: '410 ms' },
                    ].map((r) => (
                      <div key={r.name} className="flex items-center justify-between text-slate-300">
                        <span className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          <span className="text-slate-500">{r.time}</span>
                          {r.name}
                        </span>
                        <span className="text-slate-500">{r.dur}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Relay Bento Features Section */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-16 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Slack-style Priority Action Card */}
            <div className="lg:col-span-5 rounded-[22px] border border-white/[0.09] bg-[#0b101d]/75 backdrop-blur-xl p-6 flex flex-col justify-between gap-5">
              <div>
                <p className="font-mono text-[11px] text-cyan-300 mb-3">#priority-actions today</p>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Reorder 10 critical SKUs</span>
                    <span className="font-mono text-[10px] text-rose-300 bg-rose-500/15 px-2 py-0.5 rounded-full">HIGH</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Fast movers are below supplier lead time. One-click Purchase Order CSV ready for dispatch.
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => onEnterApp('inventory')}
                      className="px-3 py-1 rounded-full bg-cyan-400 text-[#041016] text-[11px] font-bold"
                    >
                      Open Reorder Plan
                    </button>
                    <button
                      onClick={() => onEnterApp('overview')}
                      className="px-3 py-1 rounded-full border border-white/15 text-slate-300 text-[11px] font-medium"
                    >
                      Show math
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-2xl font-bold tracking-tight">
                  Decisions with the <span className="font-editorial text-cyan-300">receipts.</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1.5">
                  Every recommendation displays exact ₹ impact and the underlying Python formula—no black-box guesses.
                </p>
              </div>
            </div>

            {/* 3D-feel Weekday Pillar Chart Card */}
            <div className="lg:col-span-7 rounded-[22px] border border-white/[0.09] bg-[#0b101d]/75 backdrop-blur-xl p-6 flex flex-col justify-between gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] text-slate-400">demo revenue / 6m window</p>
                  <h3 className="text-2xl font-bold tracking-tight mt-0.5">
                    Every rupee is on the <span className="font-editorial text-indigo-300">record.</span>
                  </h3>
                </div>
                <div className="text-right">
                  <p className="font-mono text-2xl font-bold text-cyan-300 tabular-nums">{demoRevenue}</p>
                  <p className="font-mono text-[10px] text-slate-400">net revenue tracked</p>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4 px-2">
                {WEEK_BARS.map((b) => (
                  <div key={b.day} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div
                      className={`w-full max-w-[54px] rounded-t-xl relative transition-all ${
                        b.active
                          ? 'bg-gradient-to-b from-cyan-300 via-cyan-500/80 to-indigo-900/40 shadow-[0_-6px_26px_rgba(34,211,238,0.45)]'
                          : 'bg-gradient-to-b from-slate-600/70 to-slate-900/50 border-t border-white/15'
                      }`}
                      style={{ height: `${b.h}%` }}
                    >
                      {b.active && (
                        <div className="h-2 w-full rounded-t-xl bg-cyan-200 shadow-[0_0_16px_#22d3ee]" />
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">{b.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Relay "Daily View" Dashboard Preview Bento */}
        <section id="daily" className="max-w-7xl mx-auto px-6 py-14 space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] text-cyan-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" /> daily view
            </span>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight">
              A <span className="font-editorial text-cyan-300">business week</span>, seen from VyaparPulse.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-[22px] border border-white/[0.09] bg-[#0b101d]/75 backdrop-blur-xl p-6 space-y-4">
              <div className="flex items-center justify-between font-mono text-[11px] text-slate-400">
                <span>modules active</span>
                <span className="text-cyan-300">7 / 7 live</span>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Demand Forecasting (ETS / Ridge / RF)', w: 90, tab: 'forecast' as TabKey },
                  { label: 'Inventory EOQ & Overdue Receivables', w: 82, tab: 'inventory' as TabKey },
                  { label: 'RFM Customer Segments & Bundles', w: 74, tab: 'customers' as TabKey },
                  { label: 'P&L Profit Bridge & What-If Sliders', w: 88, tab: 'profit' as TabKey },
                  { label: 'Manual Companies & CSV Auto-Mapper', w: 78, tab: 'data' as TabKey },
                ].map((m) => (
                  <button
                    key={m.label}
                    onClick={() => onEnterApp(m.tab)}
                    className="w-full text-left group"
                  >
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-200 group-hover:text-cyan-300 transition-colors font-medium">
                        {m.label}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 group-hover:text-cyan-300">open →</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/[0.05] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500/80 to-cyan-400 group-hover:brightness-125 transition-all"
                        style={{ width: `${m.w}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Radial Health Score Gauge Card */}
            <div className="lg:col-span-4 rounded-[22px] border border-white/[0.09] bg-[#0b101d]/75 backdrop-blur-xl p-6 flex flex-col items-center justify-center text-center gap-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">MSME Health Score</p>
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
                  <circle cx="70" cy="70" r={gaugeRadius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
                  <circle
                    cx="70"
                    cy="70"
                    r={gaugeRadius}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={gaugeCirc}
                    strokeDashoffset={gaugeOffset}
                    className="drop-shadow-[0_0_10px_rgba(34,211,238,0.6)]"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-3xl font-bold text-white tabular-nums">{demoHealth}</span>
                  <span className="font-mono text-[10px] text-slate-400">/ 100</span>
                </div>
              </div>
              <p className="text-xs text-slate-400 max-w-[220px]">
                Live score combining profitability, growth, stock cover &amp; cash collections.
              </p>
            </div>
          </div>
        </section>

        {/* 4 Specialized AI Assistants Strip */}
        <section id="assistants" className="max-w-7xl mx-auto px-6 py-12 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] text-cyan-300">• grounded copilots</p>
              <h2 className="text-3xl font-bold tracking-tight mt-1">
                Four AI assistants, <span className="font-editorial text-indigo-300">zero guesswork.</span>
              </h2>
            </div>
            <button
              onClick={() => onEnterApp('assistant')}
              className="text-xs font-mono text-cyan-300 hover:text-cyan-200"
            >
              launch AI hub →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { name: 'Vyapar Advisor', role: 'Executive CFO', icon: Sparkles, desc: 'Health score, P&L pulse & top daily actions' },
              { name: 'StockBot', role: 'Inventory Manager', icon: Database, desc: 'Critical stockouts, EOQ orders & dead stock' },
              { name: 'CashGuard', role: 'Receivables Copilot', icon: ShieldCheck, desc: 'Overdue invoices, DSO & credit readiness' },
              { name: 'GrowthSpark', role: 'Growth Strategist', icon: TrendingUp, desc: 'Forecasts, Lift bundles & churn win-back' },
            ].map(({ name, role, icon: Icon, desc }) => (
              <button
                key={name}
                onClick={() => onEnterApp('assistant')}
                className="text-left rounded-2xl border border-white/[0.09] bg-[#0b101d]/75 hover:border-cyan-400/45 p-5 transition-all group"
              >
                <span className="inline-flex p-2 rounded-xl bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 group-hover:bg-cyan-400 group-hover:text-[#041016] transition-colors">
                  <Icon className="w-4 h-4" />
                </span>
                <p className="text-sm font-bold text-white mt-3">{name}</p>
                <p className="font-mono text-[10px] text-cyan-300 mt-0.5">{role}</p>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Split Closing CTA Bento (Dark Brand Card + Solid Electric Cyan Inversion Card) */}
        <section className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-[24px] border border-white/[0.09] bg-[#0b101d]/85 p-8 relative overflow-hidden flex flex-col justify-between min-h-[240px]">
              <ChevronsRight className="pointer-events-none w-52 h-52 text-white/[0.03] absolute -right-8 top-4" />
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-cyan-400 text-[#041016] flex items-center justify-center">
                  <ChevronsRight className="w-4 h-4 stroke-[2.6]" />
                </span>
                <span className="font-bold text-sm">VyaparPulse</span>
              </div>
              <div className="space-y-3 relative z-10">
                <p className="text-lg font-medium text-slate-200 max-w-xs leading-snug">
                  Empowering Indian MSMEs with explainable, offline-first data intelligence.
                </p>
                <div className="flex flex-wrap gap-2 font-mono text-[10px] text-slate-400">
                  {['TEAM ZERO', 'KLWIC', 'INR ₹', 'ASIET'].map((tag) => (
                    <span key={tag} className="px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.03]">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* High-Contrast Solid Electric Cyan Inversion Plate */}
            <div className="lg:col-span-7 rounded-[24px] bg-gradient-to-br from-cyan-300 via-cyan-400 to-sky-400 text-[#041016] p-8 sm:p-10 flex flex-col justify-between min-h-[240px] shadow-[0_20px_70px_rgba(34,211,238,0.28)]">
              <div className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider opacity-75">what now</p>
                <h3 className="text-3xl sm:text-4xl font-bold tracking-tight">
                  Turn your messy CSV into <span className="font-editorial text-[1.12em]">clarity</span> today.
                </h3>
                <p className="text-sm opacity-80 max-w-lg">
                  Explore the pre-loaded Demo Client immediately, or add your own company details, SKUs, and expenses manually.
                </p>
              </div>
              <div className="mt-6 bg-white rounded-full p-1.5 flex flex-wrap items-center justify-between gap-2 max-w-lg shadow-lg">
                <button
                  onClick={onAddCompany}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add your company
                </button>
                <button
                  onClick={() => onEnterApp('overview')}
                  className="px-5 py-2.5 rounded-full bg-[#05070e] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3 h-3 fill-current" /> Launch Dashboard
                </button>
              </div>
            </div>
          </div>

          {/* 3-item Monospace Status Strip */}
          <div className="mt-10 pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] text-slate-400">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" /> 100% offline deterministic engine
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" /> zero hallucinations / semantic KPIs
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" /> INR ₹ native · GST &amp; festival-aware
            </span>
          </div>

          {/* Minimal Footer */}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 text-[11px] text-slate-500">
            <span className="font-semibold text-slate-300">
              TEAM ZERO — Najaah Kappil · Sabith Ali C · Vyshnav V · Nagalekshmi T K
            </span>
            <span>Adi Shankara Institute of Engineering and Technology · KLWIC Hackathon</span>
          </footer>
        </section>
      </main>
    </div>
  )
}
