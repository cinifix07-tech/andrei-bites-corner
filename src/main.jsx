import { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './admin/index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <Suspense fallback={<div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>Loading...</div>}>
    <App />
  </Suspense>,
)
