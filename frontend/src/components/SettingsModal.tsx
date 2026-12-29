import { KeyRound, ShieldCheck, X } from 'lucide-react'

interface Props {
  open: boolean
  onClose: () => void
  llmProvider: string
  setLlmProvider: (v: string) => void
  llmApiKey: string
  setLlmApiKey: (v: string) => void
}

export default function SettingsModal({
  open,
  onClose,
  llmProvider,
  setLlmProvider,
  llmApiKey,
  setLlmApiKey,
}: Props) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">AI Narration Settings (Optional)</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Offline by default:</strong> VyaparPulse works 100% without any API key using its deterministic semantic engine. Keys entered here stay strictly in browser memory and are never saved to disk or committed.
            </p>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Optional LLM Provider</label>
            <select
              value={llmProvider}
              onChange={(e) => setLlmProvider(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white text-sm"
            >
              <option value="gemini">Google Gemini (gemini-2.0-flash)</option>
              <option value="openai">OpenAI (gpt-4o-mini)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">API Key (leave blank for offline mode)</label>
            <input
              type="password"
              value={llmApiKey}
              onChange={(e) => setLlmApiKey(e.target.value)}
              placeholder="Paste key to enhance Ask Vyapar phrasing…"
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            {llmApiKey && (
              <button
                onClick={() => setLlmApiKey('')}
                className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
              >
                Clear Key
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
            >
              Save & Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
