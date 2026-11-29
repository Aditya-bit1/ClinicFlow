import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { ClinicProvider } from './context/ClinicContext.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ClinicProvider>
      <App />
    </ClinicProvider>
  </React.StrictMode>
)
