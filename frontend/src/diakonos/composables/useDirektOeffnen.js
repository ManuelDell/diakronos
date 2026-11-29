/**
 * CHAT-H1 — die EINE Stelle, an der ein Direktgespräch geöffnet wird.
 *
 * Profil („Nachricht schreiben“), Suche und die Personenliste hinter dem „+“
 * rufen alle denselben Serverweg (`chat.direkt_oeffnen`, idempotent: legt an
 * oder liefert das vorhandene Gespräch). Rechte entscheidet der Server (403).
 */
import { apiCall } from './useApi.js'
import { chatAdresse } from './nachrichtenDirekt.mjs'

/** Kennung des Direktgesprächs mit `mitglied` ('' wenn der Server keine nennt). */
export async function direktKennung(mitglied) {
    const gespraech = await apiCall('chat.direkt_oeffnen', { mitglied })
    return String(gespraech?.name || '').trim()
}

/** Gespräch öffnen UND dorthin wechseln. Rückgabe: die Kennung ('' = nicht geöffnet). */
export async function direktOeffnen(mitglied) {
    const kennung = await direktKennung(mitglied)
    if (kennung && typeof window !== 'undefined') window.location.hash = chatAdresse(kennung)
    return kennung
}
