import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Elemento #root não encontrado no index.html')

/*
 * Modo demo (temporário, só em desenvolvimento). O import dinâmico dentro do
 * if garante que o módulo não entre no bundle de produção — o Vite descarta o
 * ramo inteiro quando import.meta.env.DEV é falso.
 */
async function iniciar() {
  if (import.meta.env.DEV) {
    const { ativarDemoSePedido } = await import('./dev/demo.ts')
    ativarDemoSePedido()
  }

  createRoot(rootElement!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void iniciar()
