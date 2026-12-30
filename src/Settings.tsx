import { useState } from 'react'

type Props = { value: string; onSave: (key: string) => void; onClose: () => void }

export default function Settings({ value, onSave, onClose }: Props) {
  const [key, setKey] = useState(value)
  return (
    <div role="dialog" aria-modal="true" aria-label="Einstellungen" className="fixed inset-0 z-10 flex items-center bg-black/80 p-4">
      <div className="mx-auto w-full max-w-md space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
        <h2 className="text-lg font-semibold">Einstellungen</h2>
        <p className="text-sm text-zinc-400">
          {value ? 'Dein Anthropic API-Key' : 'Willkommen bei Mindr! Gib zum Start deinen Anthropic API-Key ein.'} Er wird nur in diesem Browser gespeichert.
        </p>
        <input type="password" className="field" aria-label="API-Key" placeholder="sk-ant-…" autoComplete="off" autoCapitalize="off"
          value={key} onChange={(e) => setKey(e.target.value)} />
        <button onClick={() => onSave(key.trim())} disabled={!key.trim()} className="w-full rounded-xl bg-indigo-600 py-3 font-semibold disabled:opacity-40">Speichern</button>
        {value && <button onClick={() => onSave('')} className="w-full py-2 text-red-400">Key löschen</button>}
        <button onClick={onClose} className="w-full py-2 text-zinc-400">Schließen</button>
      </div>
    </div>
  )
}
