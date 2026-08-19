import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    // 5173 já está liberado no CORS do backend (SecurityConfig).
    // Mudar de porta aqui quebra todas as requisições no navegador.
    port: 5173,
    strictPort: true,
  },
})
