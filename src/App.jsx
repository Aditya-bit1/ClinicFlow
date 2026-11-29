import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Reception from './pages/Reception.jsx'
import Doctor from './pages/Doctor.jsx'
import Admin from './pages/Admin.jsx'

const PAGES = { reception: Reception, doctor: Doctor, admin: Admin }
const fromHash = () => { const h = window.location.hash.slice(1); return PAGES[h] ? h : 'reception' }

export default function App() {
  const [view, setView] = useState(fromHash)
  useEffect(() => {
    const f = () => setView(fromHash())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const go = (id) => { window.location.hash = id }
  const Page = PAGES[view]
  return (
    <div className="layout">
      <Sidebar view={view} onNavigate={go} />
      <main className="main"><Page /></main>
    </div>
  )
}
