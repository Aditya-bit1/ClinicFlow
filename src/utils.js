// Keyword list used ONLY to surface text for human review. It does not diagnose or rank patients.
export const ALERT_TERMS = [
  'chest pain', 'breathless', 'shortness of breath', 'difficulty breathing',
  'unconscious', 'fainting', 'severe bleeding', 'seizure', 'high fever',
  'head injury', 'slurred speech', 'severe abdominal pain',
]

export const findAlertTerms = (text = '') => {
  const t = text.toLowerCase()
  return ALERT_TERMS.filter((k) => t.includes(k))
}

export const minutesBetween = (from, to = Date.now()) =>
  Math.max(0, Math.floor((to - from) / 60000))

export const fmtMinutes = (m) =>
  m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`

// Waiting time stops counting once the doctor accepts the patient.
export const waitMinutes = (p, now) => minutesBetween(p.registeredAt, p.acceptedAt || (p.status === 'Completed' ? p.completedAt : now))

export const newId = () => {
  const c = globalThis.crypto
  if (c?.randomUUID) return `p_${c.randomUUID()}`
  const rnd = c?.getRandomValues ? Array.from(c.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('') : Math.random().toString(36).slice(2)
  return `p_${Date.now().toString(36)}${rnd}`
}

export const nextToken = (patients) => {
  const max = patients.reduce((m, p) => Math.max(m, parseInt(p.token.split('-')[1], 10) || 0), 0)
  return `CF-${String(max + 1).padStart(3, '0')}`
}

export const doctorStatus = (doc, patients) => {
  if (doc.availability === 'Off duty') return 'Off duty'
  return patients.some((p) => p.doctorId === doc.id && p.status === 'In consultation') ? 'Busy' : 'Available'
}

export const DETECTION_LIMITATION =
  'Review flags only check a short list of English phrases (for example \u201cchest pain\u201d). Symptoms written in Hindi, Odia or any other language are not checked, and no flag does not mean no concern. Medical staff must read every symptom note.'

export const STATUSES = ['Waiting', 'Assigned', 'In consultation', 'Completed']
export const LANGUAGES = ['Hindi', 'English', 'Odia', 'Bengali', 'Telugu', 'Tamil', 'Marathi', 'Gujarati']

// True if timestamp `ts` falls on the same local calendar date as `ref`.
export const isSameLocalDay = (ts, ref = Date.now()) =>
  typeof ts === 'number' && new Date(ts).toDateString() === new Date(ref).toDateString()
