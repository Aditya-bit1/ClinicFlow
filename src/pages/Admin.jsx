import { useClinic } from '../context/ClinicContext.jsx'
import { StatCard, StatusBadge, Wait, DetectionNotice } from '../components/Common.jsx'
import { STATUSES, doctorStatus, findAlertTerms, waitMinutes } from '../utils.js'

export default function Admin() {
  const { patients, doctors, now } = useClinic()
  const by = (s) => patients.filter((p) => p.status === s).length
  const waiting = by('Waiting') + by('Assigned')
  const stats = doctors.map((d) => ({ d, st: doctorStatus(d, patients) }))
  const avail = stats.filter((s) => s.st === 'Available').length
  const busy = stats.filter((s) => s.st === 'Busy').length
  const off = stats.filter((s) => s.st === 'Off duty').length
  const pendingFlags = patients.filter((p) => p.status !== 'Completed' && !p.alertReviewed && findAlertTerms(p.symptoms).length).length
  const unassigned = patients.filter((p) => p.status === 'Waiting')
  const maxLoad = Math.max(1, ...doctors.map((d) => patients.filter((p) => p.doctorId === d.id).length))

  return (
    <>
      <header className="page-head"><h1>Admin</h1><p className="muted">Live overview of patients and doctors.</p></header>
      <div className="grid g4">
        <StatCard label="Total patients" value={patients.length} />
        <StatCard label="Waiting" value={waiting} hint={`${by('Waiting')} unassigned · ${by('Assigned')} assigned`} />
        <StatCard label="Completed" value={by('Completed')} hint={`${by('In consultation')} in consultation`} />
        <StatCard label="Doctors" value={`${avail} available`} hint={`${busy} busy · ${off} off duty`} />
      </div>
      <DetectionNotice />
      {pendingFlags > 0 && <div className="notice warn">{pendingFlags} flagged symptom note{pendingFlags > 1 ? 's' : ''} not yet reviewed. <strong>Requires medical staff review.</strong></div>}

      <div className="split even">
        <section className="card">
          <h2>Doctor workload</h2>
          <div className="table-wrap"><table>
            <thead><tr><th>Doctor</th><th>Status</th><th>Assigned</th><th>In consult</th><th>Done</th><th>Load</th></tr></thead>
            <tbody>
              {stats.map(({ d, st }) => {
                const mine = patients.filter((p) => p.doctorId === d.id)
                const pend = mine.filter((p) => p.status === 'Assigned').length
                const inc = mine.filter((p) => p.status === 'In consultation').length
                const dn = mine.filter((p) => p.status === 'Completed').length
                return (
                  <tr key={d.id}>
                    <td><strong>{d.name}</strong><div className="muted small">{d.specialty}</div></td>
                    <td><span className={`dot d-${st.toLowerCase().replace(' ', '-')}`}>{st}</span></td>
                    <td>{pend}</td><td>{inc}</td><td>{dn}</td>
                    <td><div className="bar" title={`${mine.length} patients total`}><span style={{ width: `${(mine.length / maxLoad) * 100}%` }} /></div></td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
        </section>

        <section className="card">
          <h2>Queue overview</h2>
          <ul className="plain counts">
            {STATUSES.map((s) => <li key={s}><StatusBadge status={s} /> <strong>{by(s)}</strong></li>)}
          </ul>
          <h3>Waiting for a doctor ({unassigned.length})</h3>
          {unassigned.length === 0 ? <div className="muted small">Everyone has a doctor assigned.</div> :
            <ul className="plain">
              {[...unassigned].sort((a, b) => a.registeredAt - b.registeredAt).map((p) => (
                <li key={p.id} className="row between"><span><span className="mono">{p.token}</span> {p.name}</span><Wait minutes={waitMinutes(p, now)} /></li>
              ))}
            </ul>}
        </section>
      </div>
    </>
  )
}
