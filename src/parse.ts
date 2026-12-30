import type { Action } from './types'

const str = { type: 'string' }
const schema = {
  type: 'object', additionalProperties: false, required: ['actions'],
  properties: { actions: { type: 'array', items: {
    type: 'object', additionalProperties: false, required: ['type', 'title', 'recurring'],
    properties: {
      type: { type: 'string', enum: ['alarm', 'event'] }, title: str,
      time: str, start: str, end: str,
      recurring: { type: 'string', enum: ['none', 'daily', 'weekdays', 'weekly'] },
    },
  } } },
}

const system = (now: string) => `Du zerlegst deutsche Spracheingaben in Wecker und Termine.
Jetzt (Europe/Berlin): ${now}.
- alarm: nur "time" (HH:mm). Wecken/Wecker.
- event: "start" und "end" (YYYY-MM-DD HH:mm), Standarddauer 1 Stunde. Auch Erinnerungen sind events.
- Nennt ein Satz Wecker und Termin, gib beide aus. Beispiel: "Weck mich morgen um 7 wegen Zahnarzt um 9" = alarm 07:00 und event morgen 09:00.
- Relative Angaben vom jetzigen Zeitpunkt aus berechnen; Zeiten ohne Datum liegen in der Zukunft.
- title kurz und prägnant. recurring ist "none", wenn nichts Wiederkehrendes gesagt wird.
- Fehlt jede Zeitangabe, erfinde keine: lass den Eintrag weg.`

export class KeyError extends Error {}

export async function parseText(text: string, now: string, apiKey: string): Promise<Action[]> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-5-5',
      max_tokens: 4000,
      system: system(now),
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      messages: [{ role: 'user', content: text.slice(0, 1000) }],
    }),
  })
  if (res.status === 401) throw new KeyError('API-Key ungültig. Bitte in den Einstellungen prüfen.')
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error?.message ?? `Claude API Fehler ${res.status}`)
  if (data?.stop_reason !== 'end_turn') throw new Error('Keine vollständige Antwort, bitte neu formulieren.')
  return JSON.parse(data.content.find((b: { type: string }) => b.type === 'text').text).actions
}
