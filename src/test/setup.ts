import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

/*
 * jsdom não implementa matchMedia. Sem isto, useReducedMotion() do Motion
 * quebra em qualquer teste que renderize componente animado.
 * O padrão é "sem preferência" — o mesmo de um usuário comum.
 */
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
})
