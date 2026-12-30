import type { Action, Draft } from './types'

type Props = { a: Draft; onChange: (patch: Partial<Draft>) => void; onDelete: () => void; onSend: () => void }

const local = (v?: string) => v?.replace(' ', 'T') ?? ''
const plain = (v: string) => v.replace('T', ' ')

export default function ActionCard({ a, onChange, onDelete, onSend }: Props) {
  const edit = (p: Partial<Draft>) => onChange({ ...p, sent: false })
  return (
    <li className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
      <div className="flex items-center justify-between text-sm text-zinc-400">
        <span>{a.type === 'alarm' ? '⏰ Wecker' : '📅 Termin'}</span>
        <button onClick={onDelete} className="px-2 py-1 text-red-400">Löschen</button>
      </div>
      <input className="field" aria-label="Titel" value={a.title} onChange={(e) => edit({ title: e.target.value })} />
      {a.type === 'alarm' ? (
        <input type="time" aria-label="Uhrzeit" className="field" value={a.time ?? ''} onChange={(e) => edit({ time: e.target.value })} />
      ) : (
        (['start', 'end'] as const).map((k) => (
          <label key={k} className="flex items-center gap-2 text-sm text-zinc-400">
            <span className="w-10">{k === 'start' ? 'Von' : 'Bis'}</span>
            <input type="datetime-local" className="field" value={local(a[k])} onChange={(e) => edit({ [k]: plain(e.target.value) })} />
          </label>
        ))
      )}
      <select className="field" aria-label="Wiederholung" value={a.recurring} onChange={(e) => edit({ recurring: e.target.value as Action['recurring'] })}>
        <option value="none">Einmalig</option>
        <option value="daily">Täglich</option>
        <option value="weekdays">Werktags</option>
        <option value="weekly">Wöchentlich</option>
      </select>
      <button onClick={onSend} disabled={!a.title || (a.type === 'alarm' ? !a.time : !a.start || !a.end)}
        className="w-full rounded-xl bg-indigo-600 py-3 font-semibold disabled:opacity-40">
        {a.sent ? '✓ Gesendet – erneut senden' : 'An iPhone senden'}
      </button>
    </li>
  )
}
