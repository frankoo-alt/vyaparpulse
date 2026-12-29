import { useCallback, useEffect, useState } from 'react'
import {
  Bot,
  ChevronsRight,
  Database,
  Home,
  LayoutDashboard,
  Package,
  Plus,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from 'lucide-react'
import AddCompanyModal from './components/AddCompanyModal'
import AssistantView from './components/AssistantView'
import CustomersView from './components/CustomersView'
import DataHubView from './components/DataHubView'
import FloatingAssistant from './components/FloatingAssistant'
import ForecastView from './components/ForecastView'
import InventoryView from './components/InventoryView'
import OverviewView from './components/OverviewView'
import ProfitView from './components/ProfitView'
import RelayLanding from './components/RelayLanding'
import SettingsModal from './components/SettingsModal'
import { api } from './lib/api'
import { cx, fmtINR } from './lib/format'
import type { BusinessProfile, CompanyConfig, OverviewResponse, TabKey } from './types'

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'forecast', label: 'Forecast', icon: TrendingUp },
  { key: 'inventory', label: 'Inventory & Cash', icon: Package },
  { key: 'customers', label: 'Customers', icon: Users },
  { key: 'profit', label: 'Profit & What-If', icon: SlidersHorizontal },
  { key: 'assistant', label: 'AI Assistants', icon: Bot },
  { key: 'data', label: 'Companies & Data', icon: Database },
]

export default function App() {
  const [viewMode, setViewMode] = useState<'landing' | 'app'>('landing')
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([])
  const [businessId, setBusinessId] = useState('demo')
  const [days, setDays] = useState(180)
  const [tab, setTab] = useState<TabKey>('overview')
  const [overview, setOverview] = useState<OverviewResponse | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [addCompanyOpen, setAddCompanyOpen] = useState(false)
  const [editingCompany, setEditingCompany] = useState<CompanyConfig | null>(null)
  const [llmProvider, setLlmProvider] = useState('gemini')
  const [llmApiKey, setLlmApiKey] = useState('')

  const loadBusinesses = useCallback(async () => {
    try {
      const res = await api.businesses()
      setBusinesses(res.businesses)
    } catch (e) {
      setError(`Backend unreachable: ${(e as Error).message}`)
    }
  }, [])

  useEffect(() => {
    loadBusinesses()
  }, [loadBusinesses])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .overview(businessId, days)
      .then((res) => active && setOverview(res))
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [businessId, days, refreshTick])

  const openEditCompany = async (id: string) => {
    try {
      const cfg = await api.getCompany(id)
      setEditingCompany(cfg)
      setAddCompanyOpen(true)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleDeleteCompany = async (id: string) => {
    try {
      await api.deleteCompany(id)
      await loadBusinesses()
      if (businessId === id) setBusinessId('demo')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const activeBiz = businesses.find((b) => b.id === businessId) || overview?.profile
  const activeNav = NAV_ITEMS.find((n) => n.key === tab)!

  return (
    <div className="vp-dark-shell min-h-screen bg-[#05070e] text-[#f3f6fb]">
      {viewMode === 'landing' ? (
        <RelayLanding
          onEnterApp={(targetTab) => {
            if (targetTab) setTab(targetTab)
            setViewMode('app')
          }}
          onAddCompany={() => {
            setEditingCompany(null)
            setAddCompanyOpen(true)
          }}
          demoRevenue={overview ? fmtINR(overview.kpis.revenue) : '₹1.52 Cr'}
          demoHealth={overview ? overview.kpis.health_score : 62}
          demoOverdue={overview ? fmtINR(overview.kpis.overdue_receivables) : '₹21.90 L'}
        />
      ) : (
        <div className="min-h-screen flex bg-[#05070e] text-slate-100">
          {/* Sidebar */}
          <aside className="hidden lg:flex flex-col w-64 bg-[#090d18]/90 backdrop-blur-xl border-r border-white/[0.08] shrink-0 sticky top-0 h-screen">
            <div className="px-5 py-5 border-b border-white/[0.07]">
              <button onClick={() => setViewMode('landing')} className="flex items-center gap-2.5 text-left group">
                <div className="w-9 h-9 rounded-xl bg-cyan-400 text-[#041016] flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.35)]">
                  <ChevronsRight className="w-5 h-5 stroke-[2.6]" />
                </div>
                <div>
                  <h1 className="text-base font-extrabold tracking-tight text-white group-hover:text-cyan-300 transition-colors">
                    VyaparPulse
                  </h1>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">MSME Decision OS</p>
                </div>
              </button>
            </div>

            <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
              <button
                onClick={() => setViewMode('landing')}
                className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-400 hover:bg-white/[0.04] hover:text-white transition-all mb-2"
              >
                <Home className="w-4 h-4 text-slate-500" />
                Back to Showcase
              </button>

              {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
                const active = tab === key
                return (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={cx(
                      'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all',
                      active
                        ? 'bg-cyan-400/12 text-cyan-300 border border-cyan-400/30 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                        : 'text-slate-400 hover:bg-white/[0.04] hover:text-white border border-transparent',
                    )}
                  >
                    <Icon className={cx('w-4 h-4', active ? 'text-cyan-300' : 'text-slate-500')} />
                    {label}
                  </button>
                )
              })}

              <button
                onClick={() => {
                  setEditingCompany(null)
                  setAddCompanyOpen(true)
                }}
                className="w-full mt-3 flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-full text-xs font-bold bg-cyan-400 hover:bg-cyan-300 text-[#041016] transition-colors shadow-[0_0_18px_rgba(34,211,238,0.28)]"
              >
                <Plus className="w-4 h-4" /> Add Company
              </button>
            </nav>

            <div className="p-4 border-t border-white/[0.07] space-y-2.5">
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3">
                <p className="font-mono text-[10px] font-bold uppercase text-cyan-300">TEAM ZERO · KLWIC</p>
                <p className="text-xs font-semibold text-slate-200 mt-0.5">Empowering MSMEs with AI</p>
                <p className="font-mono text-[10px] text-slate-500 mt-1">
                  INR (₹ / Rs.) · {llmApiKey ? 'LLM' : '100% offline'}
                </p>
              </div>
              <button
                onClick={() => setSettingsOpen(true)}
                className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-slate-400 hover:text-white py-2 rounded-xl border border-white/10 hover:bg-white/[0.04]"
              >
                <Settings className="w-3.5 h-3.5" /> AI Key Settings
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 flex flex-col min-w-0 relative">
            {/* Subtle top ambient cyan glow */}
            <div className="pointer-events-none absolute top-0 left-1/3 w-[520px] h-[200px] bg-cyan-500/[0.07] rounded-full blur-[110px]" />

            {/* Topbar */}
            <header className="sticky top-0 z-30 bg-[#05070e]/85 backdrop-blur-xl border-b border-white/[0.08] px-5 lg:px-7 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-white tracking-tight">{activeNav.label}</h2>
                    {activeBiz?.is_demo && (
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wide bg-cyan-400/12 text-cyan-300 border border-cyan-400/30 px-2 py-0.5 rounded-full">
                        Demo Client
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    {activeBiz ? `${activeBiz.name} · ${activeBiz.sector} · ${activeBiz.city}` : 'Loading workspace…'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={businessId}
                    onChange={(e) => setBusinessId(e.target.value)}
                    aria-label="Select company workspace"
                    className="text-xs font-semibold bg-[#0b101d] border border-white/15 rounded-full px-3.5 py-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
                  >
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => {
                      setEditingCompany(null)
                      setAddCompanyOpen(true)
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-3.5 py-2 rounded-full border border-cyan-400/35 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Company
                  </button>

                  <div className="inline-flex bg-white/[0.04] border border-white/10 rounded-full p-1 gap-0.5 text-xs">
                    {[
                      { d: 90, label: '90d' },
                      { d: 180, label: '6m' },
                      { d: 365, label: '12m' },
                      { d: 999, label: 'All' },
                    ].map((p) => (
                      <button
                        key={p.d}
                        onClick={() => setDays(p.d)}
                        className={cx(
                          'px-2.5 py-1 rounded-full font-mono font-semibold transition-colors',
                          days === p.d ? 'bg-cyan-400 text-[#041016]' : 'text-slate-400 hover:text-white',
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setTab('assistant')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-cyan-400 hover:bg-cyan-300 text-[#041016] shadow-[0_0_20px_rgba(34,211,238,0.28)]"
                  >
                    <Bot className="w-3.5 h-3.5" /> AI Assistants
                  </button>
                </div>
              </div>

              {/* Mobile Nav */}
              <div className="flex lg:hidden gap-1.5 overflow-x-auto pt-3 pb-0.5">
                {NAV_ITEMS.map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={cx(
                      'shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border',
                      tab === key
                        ? 'bg-cyan-400 text-[#041016] border-cyan-400'
                        : 'bg-white/[0.04] text-slate-300 border-white/10',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </header>

            <main className="relative z-10 flex-1 p-5 lg:p-7 max-w-[1440px] w-full mx-auto pb-20">
              {error && (
                <div className="mb-5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
                  {error}
                </div>
              )}

              {tab === 'overview' && (
                loading || !overview ? (
                  <div className="card p-12 text-center text-sm text-slate-400">
                    Computing KPIs, anomalies, forecasts &amp; priority action recommendations…
                  </div>
                ) : (
                  <OverviewView data={overview} businessId={businessId} days={days} onNavigate={setTab} />
                )
              )}
              {tab === 'forecast' && <ForecastView businessId={businessId} />}
              {tab === 'inventory' && <InventoryView businessId={businessId} />}
              {tab === 'customers' && <CustomersView businessId={businessId} />}
              {tab === 'profit' && <ProfitView businessId={businessId} days={days} />}
              {tab === 'assistant' && (
                <AssistantView businessId={businessId} days={days} llmProvider={llmProvider} llmApiKey={llmApiKey} />
              )}
              {tab === 'data' && (
                <DataHubView
                  businessId={businessId}
                  businesses={businesses}
                  onSelectBusiness={(id) => {
                    setBusinessId(id)
                    setTab('overview')
                  }}
                  onOpenAddCompany={() => {
                    setEditingCompany(null)
                    setAddCompanyOpen(true)
                  }}
                  onEditCompany={openEditCompany}
                  onDeleteCompany={handleDeleteCompany}
                  onDataChanged={() => {
                    loadBusinesses()
                    setRefreshTick((t) => t + 1)
                  }}
                  onCustomImported={(profile) => {
                    loadBusinesses()
                    setBusinessId(profile.id)
                    setRefreshTick((t) => t + 1)
                  }}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Persistent Floating AI Assistants Drawer */}
      <FloatingAssistant
        businessId={businessId}
        businessName={activeBiz?.name || 'Demo Client'}
        days={days}
        llmProvider={llmProvider}
        llmApiKey={llmApiKey}
      />

      <AddCompanyModal
        open={addCompanyOpen}
        editingCompany={editingCompany}
        onClose={() => {
          setAddCompanyOpen(false)
          setEditingCompany(null)
        }}
        onSaved={async (profile) => {
          await loadBusinesses()
          setBusinessId(profile.id)
          setRefreshTick((t) => t + 1)
          setViewMode('app')
        }}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        llmProvider={llmProvider}
        setLlmProvider={setLlmProvider}
        llmApiKey={llmApiKey}
        setLlmApiKey={setLlmApiKey}
      />
    </div>
  )
}
