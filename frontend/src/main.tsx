import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// createRoot initialisiert die App. 
// StrictMode sorgt in der Entwicklung dafür, dass Komponenten zweimal 
// gerendert werden, um Fehler in der Logik (z.B. doppelte API-Aufrufe) 
// schneller zu finden.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)