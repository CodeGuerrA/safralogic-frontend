import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { TarefaEmEspera } from '@/api/assistente'
import { CartaoTarefaEmEspera } from './CartaoTarefaEmEspera'

function tarefa(parcial: Partial<TarefaEmEspera> = {}): TarefaEmEspera {
  return {
    titulo: 'cadastro de fazenda',
    informado: [
      { rotulo: 'Nome', valor: 'Esperança' },
      { rotulo: 'Cidade', valor: 'Sorriso' },
    ],
    faltam: ['Área', 'Estado'],
    ...parcial,
  }
}

function desenhar(extra: { tarefa?: TarefaEmEspera; desabilitado?: boolean } = {}) {
  const aoRetomar = vi.fn()
  const aoDescartar = vi.fn()
  render(
    <CartaoTarefaEmEspera
      tarefa={extra.tarefa ?? tarefa()}
      desabilitado={extra.desabilitado ?? false}
      aoRetomar={aoRetomar}
      aoDescartar={aoDescartar}
    />,
  )
  return { aoRetomar, aoDescartar }
}

describe('CartaoTarefaEmEspera', () => {
  it('mostra o título, o que já foi informado e o que falta', () => {
    desenhar()

    expect(
      screen.getByRole('heading', { name: 'Você estava em: cadastro de fazenda' }),
    ).toBeInTheDocument()
    const bloco = screen.getByRole('group', { name: 'Já informado' })
    const nome = within(bloco).getByText('Nome')
    expect(nome.tagName).toBe('DT')
    expect(nome.nextElementSibling).toHaveTextContent('Esperança')
    expect(within(bloco).getByText('Cidade').nextElementSibling).toHaveTextContent(
      'Sorriso',
    )
    expect(screen.getByText('Falta')).toBeInTheDocument()
    expect(screen.getByText('Área, Estado')).toBeInTheDocument()
  })

  it('sem nada informado, o bloco Já informado não aparece', () => {
    desenhar({ tarefa: tarefa({ informado: [] }) })

    expect(screen.queryByRole('group', { name: 'Já informado' })).not.toBeInTheDocument()
    expect(screen.queryByText('Já informado')).not.toBeInTheDocument()
    expect(screen.getByText('Área, Estado')).toBeInTheDocument()
  })

  it('Retomar chama a ação de retomar uma vez', async () => {
    const { aoRetomar, aoDescartar } = desenhar()

    await userEvent.click(screen.getByRole('button', { name: 'Retomar' }))

    expect(aoRetomar).toHaveBeenCalledTimes(1)
    expect(aoDescartar).not.toHaveBeenCalled()
  })

  it('Descartar chama a ação de descartar uma vez', async () => {
    const { aoRetomar, aoDescartar } = desenhar()

    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))

    expect(aoDescartar).toHaveBeenCalledTimes(1)
    expect(aoRetomar).not.toHaveBeenCalled()
  })

  it('desabilitado, os botões não chamam nada', async () => {
    const { aoRetomar, aoDescartar } = desenhar({ desabilitado: true })

    const retomar = screen.getByRole('button', { name: 'Retomar' })
    const descartar = screen.getByRole('button', { name: 'Descartar' })
    expect(retomar).toBeDisabled()
    expect(descartar).toBeDisabled()
    await userEvent.click(retomar)
    await userEvent.click(descartar)

    expect(aoRetomar).not.toHaveBeenCalled()
    expect(aoDescartar).not.toHaveBeenCalled()
  })

  it('os dois botões têm a mesma largura', () => {
    desenhar()

    const retomar = screen.getByRole('button', { name: 'Retomar' })
    const descartar = screen.getByRole('button', { name: 'Descartar' })
    const largura = (el: HTMLElement) =>
      el.className
        .split(/\s+/)
        .filter((c) => /^(w-|flex-1|basis-|min-w-|@\S*:w-)/.test(c))
    expect(largura(retomar).length).toBeGreaterThan(0)
    expect(largura(retomar)).toEqual(largura(descartar))
    expect(retomar.parentElement).toBe(descartar.parentElement)
  })
})
