import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ProvedorLoja } from './state/loja'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProvedorLoja>
      <App />
    </ProvedorLoja>
  </StrictMode>,
)

// Funciona offline e pode ser instalado na tela inicial (só no site publicado).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
