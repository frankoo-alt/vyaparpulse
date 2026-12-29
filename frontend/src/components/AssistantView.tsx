import { useEffect, useRef, useState } from 'react'
import { Bot, CheckCircle2, Send, ShieldCheck, Sparkles, User } from 'lucide-react'
import { api } from '../lib/api'
import { cx } from '../lib/format'
import type { AIAssistantPersona, AssistantResponse } from '../types'

interface Message {
  id: number
  role: 'user' | 'assistant'
  text: string
  data?: AssistantResponse
}

interface Props {
  businessId: string
  days: number
  llmProvider: string
  llmApiKey: string
}

function renderBold(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g)
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? (
      <strong key={i} className="font-semibold text-slate-900">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{p}</span>
    ),
  )
}

export default function AssistantView({ businessId, days, llmProvider, llmApiKey }: Props) {
  const [personas, setPersonas] = useState<AIAssistantPersona[]>([])
  const [activeId, setActiveId] = useState('advisor')
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      text: 'Namaste! Choose one of the **4 specialized AI Assistants** above — **Vyapar Advisor**, **StockBot**, **CashGuard**, or **GrowthSpark**. Every answer is grounded strictly in your live workspace metrics (zero hallucinations, 100% offline).',
    },
  ])
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api.assistants().then((r) => setPersonas(r.assistants)).catch(() => {})
    api.suggestions().then((r) => setSuggestions(r.questions)).catch(() => {})
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const activePersona = personas.find((p) => p.id === activeId)

  const send = async (text: string, overrideAssistantId?: string) => {
    const q = text.trim()
    if (!q || sending) return
    setInput('')
    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', text: q }])
    setSending(true)
    try {
      const res = await api.ask({
        business_id: businessId,
        days,
        question: q,
        assistant_id: overrideAssistantId || activeId,
        llm_provider: llmApiKey ? llmProvider : undefined,
        llm_api_key: llmApiKey || undefined,
      })
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', text: res.answer, data: res }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'assistant', text: `Sorry, I couldn't process that query: ${(err as Error).message}` },
      ])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Specialized AI Assistant Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {personas.map((p) => {
          const active = p.id === activeId
          return (
            <button
              key={p.id}
              onClick={() => {
                setActiveId(p.id)
                send(p.default_prompt, p.id)
              }}
              className={cx(
                'text-left rounded-2xl p-4 border transition-all',
                active
                  ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 bg-white hover:border-emerald-300',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cx('p-1.5 rounded-lg', active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600')}>
                  <Bot className="w-4 h-4" />
                </span>
                {active && (
                  <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Active
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-slate-900 mt-2.5">{p.name}</p>
              <p className="text-[11px] font-semibold text-emerald-700">{p.role}</p>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{p.tagline}</p>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        {/* Chat Panel */}
        <div className="card xl:col-span-3 flex flex-col h-[calc(100vh-300px)] min-h-[460px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-emerald-600 text-white">
                <Bot className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {activePersona ? `${activePersona.name} — ${activePersona.role}` : 'Ask Vyapar AI'}
                </h3>
                <p className="text-[11px] text-slate-500">Semantic KPI router · Shows verified numbers & source formula</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              {llmApiKey ? `Grounded + ${llmProvider.toUpperCase()} narration` : '100% Offline Deterministic Mode'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div className={`max-w-[88%] flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div
                    className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center ${
                      m.role === 'user' ? 'bg-slate-800 text-white' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {m.role === 'user' ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  </div>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-50 border border-slate-200/80 text-slate-700 space-y-3'
                    }`}
                  >
                    <p>{m.role === 'user' ? m.text : renderBold(m.text)}</p>

                    {m.data && m.data.metrics.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {m.data.metrics.map((met) => (
                          <div key={met.label} className="bg-white border border-slate-200 rounded-xl px-3 py-1.5">
                            <p className="text-[10px] uppercase font-semibold text-slate-400">{met.label}</p>
                            <p className="text-xs font-bold text-slate-900 tabular-nums">{met.value}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.data?.table && (
                      <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
                        <table className="w-full text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                              {m.data.table.headers.map((h) => (
                                <th key={h} className="text-left px-3 py-2 font-semibold text-slate-600">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {m.data.table.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-3 py-1.5 tabular-nums text-slate-700 whitespace-nowrap">
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {m.data?.source && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          {m.data.assistant?.name || 'Vyapar AI'} · Source: {m.data.source}
                        </span>
                        <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200">
                          {m.data.mode}
                        </span>
                      </div>
                    )}

                    {m.data?.follow_ups && m.data.follow_ups.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.data.follow_ups.map((f) => (
                          <button
                            key={f}
                            onClick={() => send(f)}
                            className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {sending && <div className="text-xs text-slate-500 pl-10 animate-pulse">Querying semantic KPI engine…</div>}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="p-3.5 border-t border-slate-200 bg-white flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask ${activePersona?.name || 'Vyapar AI'} about revenue, stockouts, overdue cash, forecasts or margins…`}
              className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> Ask
            </button>
          </form>
        </div>

        {/* Quick Prompts Sidebar */}
        <div className="card p-5 space-y-4 h-fit">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Try Asking</h4>
            <p className="text-xs text-slate-500 mt-0.5">Instant verified answers from live data</p>
          </div>
          <div className="space-y-2">
            {suggestions.map((q) => (
              <button
                key={q}
                onClick={() => send(q)}
                className="w-full text-left text-xs font-medium text-slate-700 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200/80 hover:border-emerald-200 rounded-xl px-3 py-2.5 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/60 text-[11px] text-emerald-900 leading-relaxed">
            <strong>Zero-Hallucination Design:</strong> All calculations run deterministically in Python before generating text. Optional Gemini/OpenAI keys only polish phrasing.
          </div>
        </div>
      </div>
    </div>
  )
}
