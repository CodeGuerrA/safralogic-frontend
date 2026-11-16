import { defineConfig, devices } from '@playwright/test'
import { LARGURAS } from './e2e/telas'

const PORTA = Number(process.env.PORTA_E2E ?? 5180)

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // O JSON guarda cada resultado: uma falha que não se repete ainda dá para rastrear depois.
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/resultado.json' }],
    ['./e2e/relatorio.ts'],
  ],
  use: {
    baseURL: `http://localhost:${PORTA}`,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    // O movimento (springs do motion) não muda layout final, só atrasa a foto.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: LARGURAS.map(({ largura, altura }) => ({
    name: `w${largura}`,
    use: {
      ...devices['Desktop Chrome'],
      viewport: { width: largura, height: altura },
      hasTouch: largura < 768,
      isMobile: largura < 768,
    },
  })),
  webServer: {
    command: `npm run dev -- --port ${PORTA} --strictPort`,
    url: `http://localhost:${PORTA}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
