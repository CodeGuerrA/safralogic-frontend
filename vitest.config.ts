import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      css: false,
      // Os testes da calculadora digitam o laudo inteiro e levam ~2 s parados; com a
      // máquina carregada passavam dos 5 s padrão e falhavam por tempo. 15 s é o
      // padrão do próprio Vitest no modo navegador.
      testTimeout: 15_000,
      exclude: ['node_modules/**', 'dist/**', 'e2e/**'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'lcov'],
        exclude: [
          'src/dev/**',
          'src/prototipo/**',
          'src/**/*.test.{ts,tsx}',
          'src/test/**',
          'src/api/generated/**',
        ],
      },
    },
  }),
)
