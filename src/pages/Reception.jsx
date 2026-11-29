import { useMemo, useRef, useState } from 'react'
import { Search, CheckCircle2, X, UserPlus } from 'lucide-react'
import { useClinic } from '../context/ClinicContext.jsx'
import { StatusBadge, Wait, ReviewFlag, DetectionNotice } from '../components/Common.jsx'
import { LANGUAGES, STATUSES, doctorStatus, findAlertTerms, waitMinutes } from '../utils.js'

const EMPTY = { name: '', age: '', gender: 'Female', language: 'Hindi', symptoms: '', doctorId: '' }

function RegistrationForm() {
  const { doctors, patients, registerPatient } = useClinic()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(null)
  const [saveError, setSaveError] = useState('')
  const submitting = useRef(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setDone(null) // clear any previous success message at the start of every attempt
    const er = {}
    if (!form.name.trim()) er.name = 'Enter the patient name.'
    const age = String(form.age).trim()
    if (!/^\d+$/.test(age) || Number(age) > 120) er.age = 'Enter a whole number between 0 and 120.'
    if (!form.symptoms.trim()) er.symptoms = 'Describe the symptoms in the patient\u2019s words.'
    setErrors(er)
    if (Object.keys(er).length) return
    if (submitting.current) return // ignore double clicks while saving
    submitting.current = true
    try {
      setDone(await registerPatient(form))
      setForm(EMPTY)
      setSaveError('')
    } catch (err) {
      setSaveError(err.message)
    } finally {
      submitting.current = false
    }
  }

  return (
    <section className="card">
      <h2><UserPlus size={18} /> Register patient</h2>
      {done && (
        <div className="notice ok" role="status">
          <CheckCircle2 size={18} />
          <div>
            <strong>Registered. Token {done.token}</strong>
            <div className="small">{done.name} has been added to the queue.</div>
          </div>
          <button className="icon-btn" onClick={() => setDone(null)} aria-label="Dismiss"><X size={16} /></button>
        </div>
      )}
      <form onSubmit={submit} noValidate>
        <div className="grid g2">
          <label>Full name
            <input value={form.name} onChange={set('name')} autoComplete="off" />
            {errors.name && <span className="err">{errors.name}</span>}
          </label>
          <label>Age
            <input type="number" min="0" max="120" step="1" inputMode="numeric" value={form.age} onChange={set('age')} />
            {errors.age && <span className="err">{errors.age}</span>}
          </label>
          <label>Gender
            <select value={form.gender} onChange={set('gender')}>
              <option>Female</option><option>Male</option><option>Other</option>
            </select>
          </label>
          <label>Preferred language
            <select value={form.language} onChange={set('language')}>
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        </div>
        <label>Symptoms
          <textarea className="symptoms" rows={6} value={form.symptoms} onChange={set('symptoms')} spellCheck
            placeholder="Type or dictate the symptoms here. Edit the text freely before confirming." />
          <span className="muted small">Plain text field: any dictation tool that types into text boxes (for example Wispr Flow) works here. Review and correct the text before confirming.</span>
          {errors.symptoms && <span className="err">{errors.symptoms}</span>}
        </label>
        <DetectionNotice />
        <label>Assign doctor (optional)
          <select value={form.doctorId} onChange={set('doctorId')}>
            <option value="">Leave unassigned</option>
            {doctors.map((d) => {
              const st = doctorStatus(d, patients)
              return <option key={d.id} value={d.id} disabled={st === 'Off duty'}>{d.name} · {d.specialty} ({st})</option>
            })}
          </select>
        </label>
        {saveError && <div className="err" role="alert">{saveError}</div>}
        <button className="btn primary" type="submit">Confirm and generate token</button>
      </form>
    </section>
  )
}

function Queue() {
  const { patients, doctors, now, assign } = useClinic()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('All')
  const [doc, setDoc] = useState('All')
  const [assignError, setAssignError] = useState('')
  const onAssign = async (id, doctorId) => {
    const res = await assign(id, doctorId)
    setAssignError(res.ok ? '' : res.message)
  }

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return [...patients]
      .sort((a, b) => a.registeredAt - b.registeredAt) // arrival order only
      .filter((p) => status === 'All' || p.status === status)
      .filter((p) => doc === 'All' || (doc === 'none' ? !p.doctorId : p.doctorId === doc))
      .filter((p) => !term || [p.token, p.name, p.symptoms, p.language].some((v) => v.toLowerCase().includes(term)))
  }, [patients, q, status, doc])

  const filtered = q || status !== 'All' || doc !== 'All'
  const clear = () => { setQ(''); setStatus('All'); setDoc('All') }
  const docName = (id) => doctors.find((d) => d.id === id)?.name || '—'

  return (
    <section className="card">
      <h2>Patient queue <span className="muted small">({rows.length} of {patients.length})</span></h2>
      <div className="toolbar">
        <div className="search"><Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search token, name or symptoms" aria-label="Search patients" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="All">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={doc} onChange={(e) => setDoc(e.target.value)} aria-label="Filter by doctor">
          <option value="All">All doctors</option>
          <option value="none">Unassigned</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {filtered && <button className="btn" onClick={clear}>Clear filters</button>}
      </div>
      {assignError && (
        <div className="notice warn" role="alert">
          <span>{assignError}</span>
          <button className="icon-btn" onClick={() => setAssignError('')} aria-label="Dismiss message"><X size={16} /></button>
        </div>
      )}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Token</th><th>Patient</th><th>Symptoms</th><th>Status</th><th>Doctor</th><th>Waiting</th></tr></thead>
          <tbody>
            {rows.map((p) => {
              const terms = findAlertTerms(p.symptoms)
              const canAssign = p.status === 'Waiting' || p.status === 'Assigned'
              return (
                <tr key={p.id}>
                  <td className="mono">{p.token}</td>
                  <td><strong>{p.name}</strong><div className="muted small">{p.age} yrs · {p.gender} · {p.language}</div></td>
                  <td className="sym">{p.symptoms}
                    {terms.length > 0 && !p.alertReviewed && <div><ReviewFlag terms={terms} compact /></div>}
                  </td>
                  <td><StatusBadge status={p.status} />
                    {p.reassignRequest && <div className="small warn-text">Reassignment requested: {p.reassignRequest.reason}</div>}
                  </td>
                  <td>
                    {canAssign ? (
                      <select value={p.doctorId || ''} onChange={(e) => onAssign(p.id, e.target.value)} aria-label={`Assign doctor for ${p.token}`}>
                        <option value="">Unassigned</option>
                        {doctors.map((d) => <option key={d.id} value={d.id} disabled={d.availability === 'Off duty'}>{d.name}{d.availability === 'Off duty' ? ' (off duty)' : ''}</option>)}
                      </select>
                    ) : docName(p.doctorId)}
                  </td>
                  <td><Wait minutes={waitMinutes(p, now)} /></td>
                </tr>
              )
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="empty">No patients match. Adjust the search or clear the filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="muted small">Listed in order of arrival. Doctors and medical staff decide the order of care.</p>
    </section>
  )
}

export default function Reception() {
  return (
    <>
      <header className="page-head"><h1>Reception</h1><p className="muted">Register patients and manage the shared queue.</p></header>
      <div className="split"><RegistrationForm /><Queue /></div>
    </>
  )
}
