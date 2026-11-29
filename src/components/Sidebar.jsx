import { useState } from 'react'
import { ClipboardList, Stethoscope, LayoutDashboard, RotateCcw, Activity } from 'lucide-react'
import { useClinic } from '../context/ClinicContext.jsx'

const NAV = [
  { id: 'reception', label: 'Reception', icon: ClipboardList },
  { id: 'doctor', label: 'Doctor', icon: Stethoscope },
  { id: 'admin', label: 'Admin', icon: LayoutDashboard },
]

export default function Sidebar({ view, onNavigate }) {
  const { resetDemo } = useClinic()
  const [resetMessage, setResetMessage] = useState('')
  const reset = async () => {
    if (!window.confirm('Reset all data to the fictional sample data? Current queue will be lost.')) return
    const result = await resetDemo()
    setResetMessage(result.ok ? 'Sample data restored.' : result.message)
  }
  return (
    <aside className="sidebar">
      <div className="brand"><Activity size={22} /> <span>ClinicFlow</span></div>
      <nav aria-label="Dashboards">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => onNavigate(id)} aria-current={view === id ? 'page' : undefined}>
            <Icon size={18} /> {label}
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">
        <button className="nav-item" onClick={reset}><RotateCcw size={16} /> Reset sample data</button>
        {resetMessage && <p className="muted small" role="status">{resetMessage}</p>}
        <p className="muted small">Prototype with fictional data. Stored in this browser only.</p>
      </div>
    </aside>
  )
}
