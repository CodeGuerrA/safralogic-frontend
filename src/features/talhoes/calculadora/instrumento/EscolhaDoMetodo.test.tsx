import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EscolhaDoMetodo } from './EscolhaDoMetodo'
import { METODOS, METODOS_DE_CALAGEM } from './metodos'

describe('EscolhaDoMetodo', () => {
  it('doisGruposComTitulo_eUmaOpcaoMarcada', () => {
    render(<EscolhaDoMetodo ativo="indices" sugeridos={[]} aoEscolher={vi.fn()} />)

    expect(screen.getByText('Ler a amostra')).toBeInTheDocument()
    expect(screen.getByText('Recomendar a correção')).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(screen.getByRole('radio', { name: /Índices/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /Gesso/ })).toHaveAttribute('tabindex', '-1')
  })

  it('calagem_abreOSegmentadoComOMetodoDaRegiaoMarcadoEmTexto', () => {
    render(
      <EscolhaDoMetodo ativo="calagem-mg" sugeridos={['calagem-mg']} aoEscolher={vi.fn()} />,
    )

    const grupo = screen.getByRole('radiogroup', { name: 'Método da calagem' })
    expect(grupo).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Al e Ca\+Mg.*método da sua região/ })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(screen.getByRole('radio', { name: 'Índice SMP' })).toHaveAttribute('aria-checked', 'false')
  })

  it('foraDaCalagem_osegmentadoNaoAparece', () => {
    render(<EscolhaDoMetodo ativo="gessagem" sugeridos={[]} aoEscolher={vi.fn()} />)

    expect(screen.queryByRole('radiogroup', { name: 'Método da calagem' })).not.toBeInTheDocument()
  })

  it('calagem_escolheOMetodoDaRegiaoPrimeiro', async () => {
    const aoEscolher = vi.fn()
    render(<EscolhaDoMetodo ativo="indices" sugeridos={['calagem-smp']} aoEscolher={aoEscolher} />)

    await userEvent.click(screen.getByRole('radio', { name: /^Calagem/ }))

    expect(aoEscolher).toHaveBeenCalledWith('calagem-smp')
  })

  it('segmento_troca_eSetasAndamPeloSegmentado', async () => {
    const aoEscolher = vi.fn()
    render(<EscolhaDoMetodo ativo="calagem" sugeridos={['calagem']} aoEscolher={aoEscolher} />)

    await userEvent.click(screen.getByRole('radio', { name: 'Índice SMP' }))
    expect(aoEscolher).toHaveBeenLastCalledWith('calagem-smp')

    screen.getByRole('radio', { name: /Saturação V%/ }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(aoEscolher).toHaveBeenLastCalledWith('calagem-smp')
  })

  it('setasEmCima_andamEmCirculo_eEndVaiAoGesso', async () => {
    const aoEscolher = vi.fn()
    render(<EscolhaDoMetodo ativo="indices" sugeridos={[]} aoEscolher={aoEscolher} />)

    screen.getByRole('radio', { name: /Índices/ }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(aoEscolher).toHaveBeenLastCalledWith('balanco')
    await userEvent.keyboard('{End}')
    expect(aoEscolher).toHaveBeenLastCalledWith('gessagem')
  })

  /* O indicador desliza só no clique; pela seta do teclado a troca é seca. */
  it('indicador_soDesliza_noClique', async () => {
    function Teste() {
      return <EscolhaDoMetodo ativo="calagem" sugeridos={[]} aoEscolher={vi.fn()} />
    }
    const { container } = render(<Teste />)
    const indicador = container.querySelector('[data-indicador]')!
    expect(indicador.className).not.toMatch(/transition-transform/)

    await userEvent.click(screen.getByRole('radio', { name: 'Índice SMP' }))

    expect(container.querySelector('[data-indicador]')!.className).toMatch(/transition-transform/)
  })

  /* Rótulo e descrição de Índices, Balanço e Gesso têm uma fonte só: METODOS. */
  it('opcoesDeCima_usamORotuloEADescricaoDeMetodos', () => {
    render(<EscolhaDoMetodo ativo="indices" sugeridos={[]} aoEscolher={vi.fn()} />)

    for (const id of ['indices', 'balanco', 'gessagem'] as const) {
      const metodo = METODOS.find((m) => m.id === id)!
      const opcao = screen.getByRole('radio', { name: new RegExp(metodo.rotulo) })
      expect(opcao).toHaveTextContent(metodo.rotulo)
      expect(opcao).toHaveTextContent(metodo.descricao)
    }
  })

  /* O segmentado acompanha a lista de métodos de calagem: nada de "3" fixo no estilo. */
  it('segmentado_derivaAsColunasEALarguraDoIndicadorDoNumeroDeMetodos', () => {
    const { container } = render(
      <EscolhaDoMetodo ativo="calagem-smp" sugeridos={[]} aoEscolher={vi.fn()} />,
    )
    const total = METODOS_DE_CALAGEM.length
    const grupo = screen.getByRole('radiogroup', { name: 'Método da calagem' })
    expect(grupo.style.gridTemplateColumns).toBe(`repeat(${total}, minmax(0, 1fr))`)
    const indicador = container.querySelector<HTMLElement>('[data-indicador]')!
    expect(indicador.style.width).toMatch(new RegExp(`${1 / total}|/ ${total}\\)`))
    expect(indicador.style.transform).toBe('translateX(100%)')
  })

  it('reabrirACalagem_voltaAoUltimoMetodoEscolhidoNela', async () => {
    const aoEscolher = vi.fn()
    const { rerender } = render(
      <EscolhaDoMetodo ativo="calagem-smp" sugeridos={['calagem']} aoEscolher={aoEscolher} />,
    )
    rerender(<EscolhaDoMetodo ativo="indices" sugeridos={['calagem']} aoEscolher={aoEscolher} />)

    await userEvent.click(screen.getByRole('radio', { name: /Calagem/ }))

    expect(aoEscolher).toHaveBeenCalledWith('calagem-smp')
  })
})
