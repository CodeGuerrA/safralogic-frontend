import { afterEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { ConfiguracoesPage } from './ConfiguracoesPage'

describe('ConfiguracoesPage', () => {
  afterEach(() => {
    localStorage.clear()
    document.body.className = ''
  })

  it('liga o modo compacto: persiste no localStorage e aplica a classe no body', async () => {
    const usuario = userEvent.setup()
    renderComProviders(<ConfiguracoesPage />)

    await usuario.click(screen.getByLabelText('Modo compacto'))

    expect(document.body.classList.contains('pref-compact-ui')).toBe(true)
    expect(
      JSON.parse(localStorage.getItem('safraLogic_userSettings_v1') ?? '{}').compactMode,
    ).toBe(true)
  })

  it('carrega o estado inicial já ligado quando salvo antes', () => {
    localStorage.setItem(
      'safraLogic_userSettings_v1',
      JSON.stringify({ reducedMotion: true }),
    )
    renderComProviders(<ConfiguracoesPage />)

    expect(screen.getByLabelText('Redução de animações')).toBeChecked()
  })
})
