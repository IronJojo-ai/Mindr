import { useRef, useState } from 'react'

export function useSpeech(onText: (t: string) => void, onError: (m: string) => void) {
  const rec = useRef<any>(null)
  const [listening, setListening] = useState(false)

  function toggle(base: string) {
    if (listening) return rec.current?.stop()
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
    const hint = 'Bitte ins Textfeld tippen und das Mikrofon der iOS-Tastatur nutzen.'
    if (!SR) return onError('Spracherkennung nicht verfügbar. ' + hint)
    const r = new SR()
    let gotText = false
    r.lang = 'de-DE'
    r.interimResults = true
    r.continuous = false
    r.onresult = (e: any) => {
      const said = Array.from(e.results as ArrayLike<any>, (x) => x[0].transcript).join('')
      if (said.trim()) gotText = true
      onText(base ? base + ' ' + said : said)
    }
    r.onerror = (e: any) => {
      if (e.error === 'aborted' || gotText) return
      onError('Mikrofon-Fehler (' + e.error + '). ' + hint)
    }
    r.onend = () => setListening(false)
    rec.current = r
    try {
      r.start()
      setListening(true)
    } catch {
      onError(hint)
    }
  }

  return { listening, toggle, stop: () => rec.current?.abort() }
}
