import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

/*
 * jsdom não implementa matchMedia. Sem isto, useReducedMotion() do Motion
 * quebra em qualquer teste que renderize componente animado.
 * O padrão é "sem preferência" — o mesmo de um usuário comum.
 */
Object.defineProperty(globalThis, 'matchMedia', {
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

/*
 * jsdom não implementa ResizeObserver. Sem isto, o @radix-ui/react-use-size
 * usado por Select (mede o gatilho pra dimensionar o menu) quebra em
 * qualquer teste que renderize mais de um Select ao mesmo tempo na página.
 */
class ResizeObserverFalso {
  observe() {
    // Nunca mede nada: o jsdom não tem layout.
  }
  unobserve() {
    // Sem observação registrada, não há o que desfazer.
  }
  disconnect() {
    // Idem: o falso não guarda estado.
  }
}
globalThis.ResizeObserver = ResizeObserverFalso

/*
 * jsdom também não implementa a API de Pointer Capture. Sem isto, abrir um
 * Select do Radix via clique simulado (userEvent) quebra com
 * "target.hasPointerCapture is not a function".
 */
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false
}
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {}
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {}
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

/*
 * jsdom não implementa IntersectionObserver. O useInView do Motion (barra fixa do
 * visor no celular) depende dele; o falso nunca dispara, como uma página parada.
 */
class IntersectionObserverFalso {
  readonly root = null
  readonly rootMargin = ''
  readonly thresholds = []
  observe() {
    // Nunca dispara, como uma página parada: nada a observar.
  }
  unobserve() {
    // Sem observação registrada, não há o que desfazer.
  }
  disconnect() {
    // Idem: o falso não guarda estado.
  }
  takeRecords() {
    return []
  }
}
globalThis.IntersectionObserver =
  IntersectionObserverFalso as unknown as typeof IntersectionObserver
