import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Operacao } from '@/api/tipos'
import { LinhaDaSafra } from './LinhaDaSafra'

function operacao(id: number, date: string, parcial: Partial<Operacao> = {}): Operacao {
  return {
    id,
    fieldId: 1,
    cycleId: null,
    type: 'SPRAYING',
    status: 'COMPLETED',
    date,
    hora: '06:00',
    produto: null,
    dosagem: null,
    area: null,
    equipamento: null,
    operador: null,
    variedadeCultura: null,
    estimativaProdutividade: null,
    umidadeGraos: null,
    destino: null,
  completionNotes: null,
    ...parcial,
  }
}

/** `quantidade` operações no mesmo dia: não cabem em duas faixas, então viram grupo. */
function noMesmoDia(
  quantidade: number,
  parcial: (i: number) => Partial<Operacao> = () => ({}),
) {
  return Array.from({ length: quantidade }, (_, i) =>
    operacao(i + 1, '2026-03-10', parcial(i)),
  )
}

describe('LinhaDaSafra', () => {
  it('sem operações, diz que não há nenhuma', () => {
    render(<LinhaDaSafra operacoes={[]} />)
    expect(screen.getByText('Nenhuma operação nesta safra ainda')).toBeInTheDocument()
  })

  it('poucas operações aparecem soltas, sem grupo', () => {
    render(
      <LinhaDaSafra
        operacoes={[operacao(1, '2026-03-01'), operacao(2, '2026-04-20')]}
        inicio="2026-02-20"
      />,
    )
    expect(screen.queryByRole('button', { name: /operações/ })).not.toBeInTheDocument()
  })

  it('o que não cabe vira um botão de grupo que diz quantas e qual o pior estado', () => {
    render(
      <LinhaDaSafra
        operacoes={noMesmoDia(6, (i) => (i === 0 ? { status: 'PENDING' } : {}))}
        inicio="2026-03-01"
      />,
    )
    const grupo = screen.getByRole('button', { name: /operações em 10\/03/ })
    expect(grupo).toHaveAccessibleName(expect.stringMatching(/1 atrasada, 4 feitas/))
    expect(grupo).toHaveTextContent(/^\d+$/)
  })

  it('abre a lista do grupo, fecha com Esc e devolve o foco à marca', async () => {
    const user = userEvent.setup()
    render(<LinhaDaSafra operacoes={noMesmoDia(8)} inicio="2026-03-01" />)
    const grupo = screen.getByRole('button', { name: /operações em 10\/03/ })

    await user.click(grupo)
    const painel = screen.getByRole('dialog')
    expect(within(painel).getAllByRole('listitem').length).toBeGreaterThanOrEqual(2)
    expect(within(painel).getAllByText('10/03/2026').length).toBeGreaterThanOrEqual(2)
    expect(within(painel).getAllByText('feita').length).toBeGreaterThanOrEqual(2)

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(grupo).toHaveFocus()
  })

  describe('largura do trilho', () => {
    afterEach(() => {
      vi.useRealTimers()
      vi.restoreAllMocks()
    })

    /** Seis operações em dias seguidos: só cabem soltas se o trilho for largo. */
    const diasSeguidos = () =>
      Array.from({ length: 6 }, (_, i) => operacao(i + 1, `2026-03-0${i + 5}`))

    it('nasce na largura inicial recebida, sem esperar a medida (evita o salto de altura)', () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 2, 15))

      const { unmount } = render(
        <LinhaDaSafra operacoes={diasSeguidos()} inicio="2026-03-01" />,
      )
      // Sem dica, parte de 320 px: as marcas não cabem e viram grupo.
      expect(screen.getByRole('button', { name: /operações/ })).toBeInTheDocument()
      unmount()

      render(
        <LinhaDaSafra
          operacoes={diasSeguidos()}
          inicio="2026-03-01"
          larguraInicial={4000}
        />,
      )
      expect(screen.queryByRole('button', { name: /operações/ })).not.toBeInTheDocument()
    })

    it('avisa a largura medida do trilho', () => {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
      const aoMedir = vi.fn()
      render(<LinhaDaSafra operacoes={[]} carregando aoMedir={aoMedir} />)
      expect(aoMedir).toHaveBeenCalledWith(800)
    })
  })

  describe('no celular (gaveta de baixo)', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('abre a gaveta com a lista e, ao fechar com Esc, o foco volta à marca do grupo', async () => {
      vi.stubGlobal('matchMedia', (consulta: string) => ({
        matches: true,
        media: consulta,
        addEventListener: () => {},
        removeEventListener: () => {},
      }))
      const user = userEvent.setup()
      render(<LinhaDaSafra operacoes={noMesmoDia(8)} inicio="2026-03-01" />)
      const grupo = screen.getByRole('button', { name: /operações em 10\/03/ })

      await user.click(grupo)
      expect(
        within(screen.getByRole('dialog')).getAllByRole('listitem').length,
      ).toBeGreaterThan(1)

      await user.keyboard('{Escape}')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(grupo).toHaveFocus()
    })
  })
})
