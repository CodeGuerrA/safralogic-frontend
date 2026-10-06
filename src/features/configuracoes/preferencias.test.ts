import { afterEach, describe, expect, it } from 'vitest'
import {
  aplicarPreferencias,
  carregarPreferencias,
  salvarPreferencias,
} from './preferencias'

describe('preferencias', () => {
  afterEach(() => {
    localStorage.clear()
    document.body.className = ''
  })

  it('retorna os padrões (tudo desligado) quando não há nada salvo', () => {
    expect(carregarPreferencias()).toEqual({
      compactMode: false,
      reducedMotion: false,
      autoCollapseSidebar: false,
    })
  })

  it('salva e recarrega as preferências', () => {
    salvarPreferencias({
      compactMode: true,
      reducedMotion: true,
      autoCollapseSidebar: true,
    })

    expect(carregarPreferencias()).toEqual({
      compactMode: true,
      reducedMotion: true,
      autoCollapseSidebar: true,
    })
  })

  it('preenche com o padrão os campos ausentes de um JSON salvo por uma versão anterior', () => {
    localStorage.setItem(
      'safraLogic_userSettings_v1',
      JSON.stringify({ compactMode: true }),
    )

    expect(carregarPreferencias()).toEqual({
      compactMode: true,
      reducedMotion: false,
      autoCollapseSidebar: false,
    })
  })

  it('descarta preferência que não existe mais, como o antigo contexto do cabeçalho', () => {
    localStorage.setItem(
      'safraLogic_userSettings_v1',
      JSON.stringify({ compactMode: true, hideHeaderContext: true }),
    )

    expect(carregarPreferencias()).toEqual({
      compactMode: true,
      reducedMotion: false,
      autoCollapseSidebar: false,
    })
  })

  it('aplica e remove as 2 classes de body correspondentes', () => {
    aplicarPreferencias({
      compactMode: true,
      reducedMotion: true,
      autoCollapseSidebar: false,
    })
    expect(document.body.classList.contains('pref-compact-ui')).toBe(true)
    expect(document.body.classList.contains('pref-reduced-motion')).toBe(true)

    aplicarPreferencias({
      compactMode: false,
      reducedMotion: false,
      autoCollapseSidebar: false,
    })
    expect(document.body.classList.contains('pref-compact-ui')).toBe(false)
    expect(document.body.classList.contains('pref-reduced-motion')).toBe(false)
  })
})
