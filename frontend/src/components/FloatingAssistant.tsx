import { useEffect, useRef, useState } from 'react'
import { Bot, Send, ShieldCheck, Sparkles, X } from 'lucide-react'
import { api } from '../lib/api'
import { cx } from '../lib/format'
import type { AIAssistantPersona, AssistantResponse } from '../types'

interface Props {
  businessId: string
  businessName: string
  days: number
  llmProvider: string
  llmApiKey: string
}

interface Msg {
  id: number
  role: 'user' | 'assistant'
  text: string
  data?: AssistantResponse
}

function renderBold(text: string) {
  return text.split(/(\*\*.*?\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? (
      <strong key={i} className="font-semibold text-slate-900">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{p}</span>
    ),
  )
}

export default function FloatingAssistant({ businessId, businessName, days, llmProvider, llmApiKey }: Props) {
  const [open, setOpen] = useState(false)
  const [personas, setPersonas] = useState<AIAssistantPersona[]>([])
  const [activeId, setActiveId] = useState('advisor')
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api
      .assistants()
      .then((r) => setPersonas(r.assistants))
      .catch(() => {})
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending, open])

  const activePersona = personas.find((p) => p.id === activeId)

  const send = async (text: string) => {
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
        assistant_id: activeId,
        llm_provider: llmApiKey ? llmProvider : undefined,
        llm_api_key: llmApiKey || undefined,
      })
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', text: res.answer, data: res }])
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'assistant', text: `Error: ${(e as Error).message}` },
      ])
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-900/20 text-xs font-bold transition-transform hover:scale-105"
        >
          <Sparkles className="w-4 h-4" />
          AI Assistants
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[390px] max-w-[calc(100vw-24px)] h-[560px] max-h-[calc(100vh-40px)] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#070b14] border-b border-white/10 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-cyan-400 text-[#041016]">
                <Bot className="w-4 h-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-white">{activePersona?.name || 'Vyapar AI Assistant'}</p>
                <p className="text-[10px] text-slate-400 truncate max-w-[230px]">{businessName}</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-white/10 text-slate-300">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Persona Selector */}
          <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex gap-1.5 overflow-x-auto">
            {personas.map((p) => (
              <button
                key={p.id}
                onClick={() => setActiveId(p.id)}
                className={cx(
                  'shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-colors',
                  activeId === p.id
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300',
                )}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {messages.length === 0 && (
              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    {activePersona?.name || 'Vyapar Advisor'} — Ready
                  </p>
                  <p className="text-[11px] mt-1">{activePersona?.tagline}</p>
                </div>
                <p className="text-[11px] font-semibold text-slate-400 uppercase px-1">Quick Prompts</p>
                {(activePersona?.quick_prompts || []).map((qp) => (
                  <button
                    key={qp}
                    onClick={() => send(qp)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-700 font-medium"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={cx(
                    'max-w-[90%] rounded-2xl px-3.5 py-2.5 leading-relaxed space-y-2',
                    m.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-700',
                  )}
                >
                  <p>{m.role === 'user' ? m.text : renderBold(m.text)}</p>
                  {m.data && m.data.metrics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.data.metrics.map((met) => (
                        <span key={met.label} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[10px]">
                          <strong className="text-slate-900">{met.value}</strong>{' '}
                          <span className="text-slate-500">{met.label}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {m.data?.source && (
                    <p className="text-[10px] text-slate-400 border-t border-slate-200/70 pt-1">
                      {m.data.source} · {m.data.mode}
                    </p>
                  )}
                </div>
              </div>
            ))}
            {sending && <p className="text-[11px] text-slate-400 animate-pulse">Analyzing live data…</p>}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
            className="p-2.5 border-t border-slate-200 bg-white flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask ${activePersona?.name || 'AI'}…`}
              className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
