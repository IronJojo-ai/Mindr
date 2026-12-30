import { useState } from 'react'
import ActionCard from './ActionCard'
import { useSpeech } from './useSpeech'
import Settings from './Settings'
import { KeyError, parseText } from './parse'
import type { Action, Draft } from './types'

type Entry = Action & { sentAt: string }
const shortcut = (query: string) => {
  const a = document.createElement('a')
  a.href = `shortcuts://run-shortcut?${query}`
  a.target = '_top'
  a.click()
}

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T } catch { return fallback }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Speicher gesperrt */ }
}

export default function App() {
  const [text, setText] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>(() => load('mindr-drafts', []))
  const [history, setHistory] = useState<Entry[]>(() => load('mindr-history', []))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const speech = useSpeech(setText, setError)
  const [apiKey, setApiKey] = useState(() => load('mindr-api-key', ''))
  const [settings, setSettings] = useState(!apiKey)

  // Entwürfe sichern: iOS kann die App beim Wechsel zu Kurzbefehle neu laden
  const update = (next: Draft[]) => { setDrafts(next); save('mindr-drafts', next) }

  async function analyze() {
    if (!apiKey) return setSettings(true)
    speech.stop(); setBusy(true); setError('')
    try {
      const now = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      const actions = await parseText(text, now, apiKey)
      if (!actions.length) throw new Error('Keine Zeitangabe erkannt.')
      update(actions.map((a) => ({ ...a, id: crypto.randomUUID() })))
      setText('')
    } catch (e) {
      if (e instanceof KeyError) setSettings(true)
      setError(e instanceof Error ? e.message : 'Unbekannter Fehler')
    } finally { setBusy(false) }
  }

  function send({ id, sent, ...action }: Draft) {
    const next = [{ ...action, sentAt: new Date().toISOString() }, ...history].slice(0, 15)
    setHistory(next); save('mindr-history', next)
    update(drafts.map((d) => (d.id === id ? { ...d, sent: true } : d)))
    shortcut(`name=MindrBridge&input=text&text=${encodeURIComponent(JSON.stringify(action))}`)
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)] text-white">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mindr</h1>
        <div className="flex gap-2">
        <button onClick={() => confirm('Aufräum-Kurzbefehl wirklich starten?') && shortcut('name=MindrCleanup&input=text&text=cleanup')}
          className="rounded-full bg-zinc-900 px-3 py-2 text-sm text-zinc-300">🧹 Aufräumen</button>
          <button onClick={() => setSettings(true)} aria-label="Einstellungen" className="rounded-full bg-zinc-900 px-3 py-2 text-sm">⚙️</button>
        </div>
      </header>

      <textarea className="field" rows={3} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Weck mich morgen um 7 wegen Zahnarzt um 9" />

      <button onClick={() => { setError(''); speech.toggle(text) }}
        className={`w-full rounded-3xl py-6 text-xl font-semibold ${speech.listening ? 'animate-pulse bg-red-600' : 'bg-zinc-900'}`}>
        {speech.listening ? '■ Stopp' : '🎙 Aufnehmen'}
      </button>
      <button onClick={analyze} disabled={busy || !text.trim()} className="w-full rounded-2xl bg-white py-3 font-semibold text-black disabled:opacity-30">
        {busy ? 'Analysiere …' : 'Analysieren'}
      </button>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

      <ul className="space-y-3">
        {drafts.map((d) => (
          <ActionCard key={d.id} a={d} onSend={() => send(d)}
            onChange={(p) => update(drafts.map((x) => (x.id === d.id ? { ...x, ...p } : x)))}
            onDelete={() => update(drafts.filter((x) => x.id !== d.id))} />
        ))}
      </ul>

      {history.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm text-zinc-500">Verlauf</h2>
          <ul className="divide-y divide-zinc-900 text-sm">
            {history.map((h, i) => (
              <li key={h.sentAt + i} className="flex justify-between gap-3 py-2">
                <span className="truncate">{h.type === 'alarm' ? '⏰' : '📅'} {h.title}</span>
                <span className="shrink-0 text-zinc-500">{h.type === 'alarm' ? h.time : h.start}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {settings && (
        <Settings value={apiKey} onClose={() => setSettings(false)}
          onSave={(k) => { save('mindr-api-key', k); setApiKey(k); setError(''); setSettings(!k) }} />
      )}
    </main>
  )
}
