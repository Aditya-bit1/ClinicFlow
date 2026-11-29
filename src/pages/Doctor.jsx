import { useState } from 'react'
import { Check, X, Repeat, Flag, MapPin, Languages } from 'lucide-react'
import { useClinic } from '../context/ClinicContext.jsx'
import { StatusBadge, Wait, ReviewFlag, DetectionNotice } from '../components/Common.jsx'
import { doctorStatus, findAlertTerms, waitMinutes, isSameLocalDay } from '../utils.js'

function PatientCard({ p, doctor, busy, onCompleted }) {
  const { accept, decline, complete, requestReassign, markReviewed, now } = useClinic()
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  // Runs an action; shows the context's message if it was rejected. Resolves true when applied.
  const act = async (fn) => {
    const r = await fn()
    setError(r.ok ? '' : r.message)
    return r.ok
  }
  const terms = findAlertTerms(p.symptoms)
  const inConsult = p.status === 'In consultation'
  const offDuty = doctor.availability === 'Off duty'

  return (
    <article className="card patient">
      <div className="row between">
        <div><span className="mono">{p.token}</span> <strong>{p.name}</strong>
          <div className="muted small">{p.age} yrs · {p.gender} · {p.language}</div></div>
        <div className="right"><StatusBadge status={p.status} /><div className="muted small">Waited <Wait minutes={waitMinutes(p, now)} /></div></div>
      </div>
      <p className="sym-full">{p.symptoms}</p>

      {terms.length > 0 && !p.alertReviewed && (
        <div className="notice warn">
          <ReviewFlag terms={terms} />
          <button className="btn small-btn" onClick={() => act(() => markReviewed(p.id))}><Flag size={14} /> Mark reviewed</button>
        </div>
      )}
      {p.reassignRequest && (
        <div className="small warn-text">Reassignment requested ({p.reassignRequest.reason}). Waiting for reception.</div>
      )}

      {error && <div className="notice warn" role="alert">{error}</div>}

      {asking ? (
        <div className="row gap">
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (e.g. needs another specialty)" aria-label="Reassignment reason" />
          <button className="btn primary" onClick={async () => { if (await act(() => requestReassign(p.id, doctor.id, reason))) { setAsking(false); setReason('') } }}>Send request</button>
          <button className="btn" onClick={() => setAsking(false)}>Cancel</button>
        </div>
      ) : (
        <div className="row gap wrap">
          {!inConsult && (
            <>
              <button className="btn primary" disabled={offDuty || busy || !!p.reassignRequest} onClick={() => act(() => accept(p.id, doctor.id))}
                title={p.reassignRequest ? 'Reassignment requested. Reception must reassign this patient first.' : offDuty ? 'Set yourself available first' : busy ? 'Complete the current consultation first' : ''}>
                <Check size={15} /> Accept
              </button>
              <button className="btn" onClick={() => act(() => decline(p.id, doctor.id))}><X size={15} /> Decline</button>
              {!p.reassignRequest && <button className="btn" onClick={() => setAsking(true)}><Repeat size={15} /> Request reassignment</button>}
            </>
          )}
          {inConsult && <button className="btn primary" onClick={async () => { if (await act(() => complete(p.id, doctor.id))) onCompleted(p) }}><Check size={15} /> Mark completed</button>}
        </div>
      )}
    </article>
  )
}

export default function Doctor() {
  const { doctors, patients, setAvailability, now } = useClinic()
  const [sel, setSel] = useState(doctors[0]?.id)
  const [doneMsg, setDoneMsg] = useState('')
  const [availabilityMsg, setAvailabilityMsg] = useState('')
  const doctor = doctors.find((d) => d.id === sel) || doctors[0]
  if (!doctor) return null

  const mine = patients.filter((p) => p.doctorId === doctor.id).sort((a, b) => a.registeredAt - b.registeredAt)
  const active = mine.filter((p) => p.status === 'Assigned' || p.status === 'In consultation')
  const done = mine.filter((p) => p.status === 'Completed' && isSameLocalDay(p.completedAt, now)) // today (local date) only
  const busy = mine.some((p) => p.status === 'In consultation')
  const flagged = active.filter((p) => findAlertTerms(p.symptoms).length && !p.alertReviewed).length

  return (
    <>
      <header className="page-head"><h1>Doctor</h1><p className="muted">Choose a doctor profile to see assigned patients.</p></header>
      <div className="doc-tabs" role="tablist">
        {doctors.map((d) => {
          const st = doctorStatus(d, patients)
          return (
            <button key={d.id} role="tab" aria-selected={d.id === doctor.id} className={`doc-tab ${d.id === doctor.id ? 'active' : ''}`} onClick={() => { setSel(d.id); setDoneMsg(''); setAvailabilityMsg('') }}>
              <strong>{d.name}</strong><span className="muted small">{d.specialty}</span>
              <span className={`dot d-${st.toLowerCase().replace(' ', '-')}`}>{st}</span>
            </button>
          )
        })}
      </div>

      <section className="card row between wrap">
        <div>
          <h2>{doctor.name}</h2>
          <div className="muted">{doctor.specialty}</div>
          <div className="small row gap"><MapPin size={14} /> {doctor.room} <Languages size={14} /> {doctor.languages}</div>
        </div>
        <div className="right">
          <label className="inline">Availability
            <select value={doctor.availability} onChange={async (e) => { const result = await setAvailability(doctor.id, e.target.value); setAvailabilityMsg(result.ok ? 'Availability updated.' : result.message) }}>
              <option>Available</option><option disabled={busy}>Off duty</option>
            </select>
          </label>
          {busy && <div className="small warn-text">Complete the current consultation before going off duty.</div>}
          {availabilityMsg && <div className={availabilityMsg === 'Availability updated.' ? 'small muted' : 'small err'} role="status">{availabilityMsg}</div>}
          <div className="muted small">Current status: {doctorStatus(doctor, patients)}</div>
        </div>
      </section>

      {flagged > 0 && <div className="notice warn"><Flag size={16} /> {flagged} patient{flagged > 1 ? 's' : ''} with flagged text. <strong>Requires medical staff review.</strong></div>}

      <DetectionNotice />

      {doneMsg && (
        <div className="notice ok" role="status">
          <Check size={16} /> <span>{doneMsg}</span>
          <button className="icon-btn" onClick={() => setDoneMsg('')} aria-label="Dismiss message"><X size={16} /></button>
        </div>
      )}

      <h3>Assigned patients ({active.length})</h3>
      {active.length === 0 && <div className="card empty">No patients assigned right now. New assignments from reception appear here.</div>}
      <div className="stack">{active.map((p) => <PatientCard key={p.id} p={p} doctor={doctor} busy={busy} onCompleted={(q) => setDoneMsg(`${q.token} ${q.name} marked as completed.`)} />)}</div>

      <h3>Completed today ({done.length})</h3>
      {done.length === 0 ? <div className="muted small">None yet.</div> :
        <div className="card"><ul className="plain">{done.map((p) => <li key={p.id}><span className="mono">{p.token}</span> {p.name}</li>)}</ul></div>}
    </>
  )
}
