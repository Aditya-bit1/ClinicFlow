import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { buildSeed } from '../data/seed.js'
import { nextToken, newId, LANGUAGES } from '../utils.js'
import { validateState } from '../validate.js'

const KEY = 'clinicflow.v1'
const LOCK = 'clinicflow-write'
const Ctx = createContext(null)
export const useClinic = () => useContext(Ctx)

// Reads and validates whatever is currently in localStorage. Returns null if absent or invalid.
const readStored = () => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? validateState(JSON.parse(raw)) : null
  } catch { return null }
}

const init = () => {
  const stored = readStored()
  if (stored) return stored
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) localStorage.setItem(`${KEY}.invalid-backup`, raw) // keep unreadable data for inspection
  } catch { /* ignore */ }
  return buildSeed()
}

export function ClinicProvider({ children }) {
  const [state, setState] = useState(init)
  const [now, setNow] = useState(Date.now())
  const ref = useRef(state)

  /**
   * Read-modify-write against the LATEST stored state (not the possibly stale React state).
   * All writes run inside the Web Locks API lock "clinicflow-write" when the browser provides it
   * (secure contexts such as https or localhost), which serialises writes across tabs.
   * Without Web Locks the writes are still back-to-back synchronous read/write, but two tabs can
   * theoretically interleave; registerPatient() then verifies its write and retries (see below).
   */
  const commit = (fn, { requirePersist = true } = {}) => {
    const run = () => {
      const next = fn(readStored() || ref.current)
      if (!next) return 'rejected' // fn refused the change: nothing is written
      let persisted = true
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { persisted = false }
      if (!persisted && requirePersist) return 'persist-failed' // never report an unsaved change as successful
      ref.current = next
      setState(next)
      return persisted ? 'ok' : 'memory-only'
    }
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
    return locks?.request ? locks.request(LOCK, async () => run()) : Promise.resolve().then(run)
  }
  // Guarded changes return a consistent result and never claim success if persistence fails.
  const txr = async (fn) => {
    let message = null
    const result = await commit((s) => {
      const n = fn(s)
      if (typeof n === 'string') { message = n; return null }
      return n
    })
    if (message) return { ok: false, message }
    if (result === 'persist-failed') return { ok: false, message: 'Could not save this change in browser storage. No changes were applied; check storage availability and try again.' }
    if (result === 'rejected') return { ok: false, message: 'This change could not be applied. The data may have changed in another tab; refresh and try again.' }
    return { ok: true }
  }
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  // Cross-tab sync: only accept data that passes validation; otherwise ignore it.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return
      let next = null
      try { next = validateState(JSON.parse(e.newValue)) } catch { /* malformed JSON */ }
      if (next) { ref.current = next; setState(next) }
      else console.warn('ClinicFlow: ignored invalid data written to localStorage by another tab.')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const patch = (id, fn) => txr((s) => {
    if (!s.patients.some((p) => p.id === id)) return 'This patient was not found. The queue may have changed in another tab.'
    return { ...s, patients: s.patients.map((p) => (p.id === id ? { ...p, ...fn(p) } : p)) }
  })

  const actions = {
    async registerPatient(form) {
      // Validate every field before touching storage. All problems are reported together.
      const f = form || {}
      const name = typeof f.name === 'string' ? f.name.trim() : ''
      const symptoms = typeof f.symptoms === 'string' ? f.symptoms.trim() : ''
      const age = String(f.age ?? '').trim()
      const wantedDoctor = typeof f.doctorId === 'string' ? f.doctorId : ''
      const errs = []
      if (!name) errs.push('Enter the patient name.')
      else if (name.length > 100) errs.push('Patient name must be 100 characters or fewer.')
      if (!/^\d+$/.test(age) || Number(age) > 120) errs.push('Age must be a whole number between 0 and 120.')
      if (!['Female', 'Male', 'Other'].includes(f.gender)) errs.push('Select a valid gender.')
      if (!LANGUAGES.includes(f.language)) errs.push('Select a valid language.')
      if (!symptoms) errs.push('Describe the symptoms.')
      else if (symptoms.length > 2000) errs.push('Symptoms must be 2000 characters or fewer.')
      if (errs.length) throw new Error(errs.join(' '))

      let created
      let rejection = null
      // Up to 3 attempts: after writing, confirm our patient is really stored with a unique token.
      for (let attempt = 0; attempt < 3; attempt++) {
        const result = await commit((s) => {
          // A chosen doctor must still exist and be on duty (checked against the latest stored state). Never dropped silently.
          if (wantedDoctor) {
            const d = s.doctors.find((x) => x.id === wantedDoctor)
            if (!d) { rejection = 'The selected doctor was not found. Choose another doctor or leave the patient unassigned.'; return null }
            if (d.availability === 'Off duty') { rejection = `${d.name} is off duty. Choose another doctor or leave the patient unassigned.`; return null }
          }
          created = {
            id: newId(),
            token: nextToken(s.patients), // computed from the latest patient list
            name,
            age: Number(age),
            gender: f.gender,
            language: f.language,
            symptoms,
            status: wantedDoctor ? 'Assigned' : 'Waiting',
            doctorId: wantedDoctor || null,
            registeredAt: Date.now(),
          }
          return { ...s, patients: [...s.patients, created] }
        }, { requirePersist: true })
        if (result === 'rejected') throw new Error(rejection || 'Registration was rejected.')
        if (result === 'persist-failed') {
          throw new Error('Could not save to browser storage (it may be full or blocked). The patient was NOT registered and no token was issued.')
        }
        // Read back: success only if our patient is really stored. Otherwise another tab overwrote it: retry with a fresh token.
        if (readStored()?.patients.some((p) => p.id === created.id)) return created
      }
      throw new Error('Could not confirm the registration was saved. The patient was NOT registered. Please try again.')
    },
    // Reassign/unassign: only Waiting or Assigned patients, only to an existing doctor who is not Off duty. Resolves { ok, message? }.
    assign: (id, doctorId) =>
      txr((s) => {
        const p = s.patients.find((x) => x.id === id)
        if (!p) return 'This patient was not found. The queue may have changed in another tab.'
        if (p.status !== 'Waiting' && p.status !== 'Assigned') return `The doctor cannot be changed for a patient who is ${p.status.toLowerCase()}.`
        if (doctorId) {
          const d = s.doctors.find((x) => x.id === doctorId)
          if (!d) return 'The selected doctor was not found.'
          if (d.availability === 'Off duty') return `${d.name} is off duty. Choose another doctor.`
        }
        return { ...s, patients: s.patients.map((x) => (x.id === id ? { ...x, doctorId: doctorId || null, status: doctorId ? 'Assigned' : 'Waiting', reassignRequest: null } : x)) }
      }),
    // Accept: patient must be Assigned to this doctor, doctor must be on duty and free, and no reassignment request pending.
    accept: (id, doctorId) =>
      txr((s) => {
        const p = s.patients.find((x) => x.id === id)
        const d = s.doctors.find((x) => x.id === doctorId)
        if (!p) return 'This patient was not found. The queue may have changed in another tab.'
        if (!d) return 'Doctor profile not found.'
        if (p.status !== 'Assigned' || p.doctorId !== d.id) return `This patient is no longer assigned to you (status: ${p.status}). The queue may have changed.`
        if (p.reassignRequest) return 'A reassignment was requested for this patient. Reception must reassign them before they can be accepted.'
        if (d.availability === 'Off duty') return 'You are marked Off duty. Set yourself Available before accepting patients.'
        if (s.patients.some((x) => x.doctorId === d.id && x.status === 'In consultation')) return 'Finish your current consultation before accepting another patient.'
        return { ...s, patients: s.patients.map((x) => (x.id === id ? { ...x, status: 'In consultation', acceptedAt: Date.now() } : x)) }
      }),
    // Complete: only a patient In consultation with this doctor. Resolves { ok, message? }.
    complete: (id, doctorId) =>
      txr((s) => {
        const p = s.patients.find((x) => x.id === id)
        if (!p) return 'This patient was not found. The queue may have changed in another tab.'
        if (!doctorId || !s.doctors.some((d) => d.id === doctorId)) return 'Doctor profile not found.'
        if (p.status !== 'In consultation' || p.doctorId !== doctorId)
          return `This patient is no longer in consultation with you (status: ${p.status}). The queue may have changed.`
        return { ...s, patients: s.patients.map((x) => (x.id === id ? { ...x, status: 'Completed', completedAt: Date.now() } : x)) }
      }),
    // Decline: only a valid Assigned patient belonging to the requesting doctor. Resolves { ok, message? }.
    decline: (id, doctorId) =>
      txr((s) => {
        const p = s.patients.find((x) => x.id === id)
        if (!p) return 'This patient was not found. The queue may have changed in another tab.'
        if (p.status !== 'Assigned' || !doctorId || p.doctorId !== doctorId || !s.doctors.some((d) => d.id === doctorId))
          return `This patient is no longer assigned to you (status: ${p.status}). The queue may have changed.`
        return { ...s, patients: s.patients.map((x) => (x.id === id ? { ...x, status: 'Waiting', doctorId: null, reassignRequest: null, declinedBy: [...(x.declinedBy || []), doctorId] } : x)) }
      }),
    // Reassignment request: only a valid Assigned patient belonging to the requesting doctor, one pending request at a time.
    requestReassign: (id, doctorId, reason) =>
      txr((s) => {
        const p = s.patients.find((x) => x.id === id)
        if (!p) return 'This patient was not found. The queue may have changed in another tab.'
        if (p.status !== 'Assigned' || !doctorId || p.doctorId !== doctorId || !s.doctors.some((d) => d.id === doctorId))
          return `This patient is no longer assigned to you (status: ${p.status}). The queue may have changed.`
        if (p.reassignRequest) return 'A reassignment request is already pending for this patient.'
        const text = String(reason ?? '').trim().slice(0, 200) || 'No reason given'
        return { ...s, patients: s.patients.map((x) => (x.id === id ? { ...x, reassignRequest: { reason: text, at: Date.now(), from: doctorId } } : x)) }
      }),
    markReviewed: (id) => patch(id, () => ({ alertReviewed: true })),
    // Only valid availability values are accepted; active consultations cannot be taken off duty.
    setAvailability: (docId, availability) =>
      txr((s) => {
        if (!['Available', 'Off duty'].includes(availability)) return 'Choose a valid availability status.'
        if (!s.doctors.some((d) => d.id === docId)) return 'Doctor profile not found.'
        if (availability === 'Off duty' && s.patients.some((p) => p.doctorId === docId && p.status === 'In consultation')) return 'Complete the current consultation before going off duty.'
        return { ...s, doctors: s.doctors.map((d) => (d.id === docId ? { ...d, availability } : d)) }
      }),
    resetDemo: async () => {
      const result = await commit(() => buildSeed())
      return result === 'ok' ? { ok: true } : { ok: false, message: 'Could not reset data because browser storage is unavailable.' }
    },
  }

  return <Ctx.Provider value={{ ...state, now, ...actions }}>{children}</Ctx.Provider>
}
