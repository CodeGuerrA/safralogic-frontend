import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { salvarBlobComoArquivo } from '@/lib/arquivo'
import { HistoricoCalculos } from './HistoricoCalculos'

vi.mock('@/lib/arquivo', () => ({ salvarBlobComoArquivo: vi.fn() }))

// jsdom não cria URL de Blob; o visor só precisa de uma.
URL.createObjectURL = vi.fn(() => 'blob:pdf')
URL.revokeObjectURL = vi.fn()

/** A listagem como o backend manda (VIA_DTO): os totais dentro de "page". */
function pagina(
  registros: unknown[],
  numero = 0,
  totalPaginas = 1,
  totalItens = registros.length,
) {
  return {
    content: registros,
    page: {
      size: 10,
      number: numero,
      totalElements: totalItens,
      totalPages: totalPaginas,
    },
  }
}

/** Responde a lista do histórico em JSON e os downloads como arquivo. */
const CSV = 'id;metodo\n6;SMP'

/*
 * Confere o conteúdo salvo, não a classe: o Response do Node devolve o Blob do
 * Node, que não é instância do Blob do jsdom, então `expect.any(Blob)` reprovava
 * mesmo com o arquivo certo.
 */
async function conteudoSalvo(nome: string) {
  await waitFor(() =>
    expect(salvarBlobComoArquivo).toHaveBeenCalledWith(expect.anything(), nome),
  )
  const [blob] = vi.mocked(salvarBlobComoArquivo).mock.calls.find(([, n]) => n === nome)!
  return blob.text()
}

function servidor(registros: unknown[], download: Response | null = null) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((entrada) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada)
    if (url.includes('/reports/')) {
      // Corpo em texto, não `new Blob(...)`: o Response do Node não reconhece o
      // Blob do jsdom e mandaria a string "[object Blob]" no lugar do arquivo.
      const csv = url.endsWith('/csv')
      return Promise.resolve(
        download ??
          new Response(csv ? CSV : '%PDF', {
            status: 200,
            headers: { 'Content-Type': csv ? 'text/csv' : 'application/pdf' },
          }),
      )
    }
    return Promise.resolve(
      new Response(JSON.stringify(pagina(registros)), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
  })
}

const REGISTRO_BALANCO = {
  id: 5,
  fieldId: 7,
  cycleId: null,
  method: 'CATION_BALANCE',
  methodName: 'Balanço de cátions',
  formula: 'Ca/Mg | Ca/K | Mg/K | (Ca+Mg)/K',
  source: 'LOPES & GUILHERME. ANDA, 2004. (Boletim Técnico, 2).',
  input: { calcium: 0.4, magnesium: 0.1, potassium: 0.05 },
  result: {
    calciumMagnesiumRatio: { value: 4.0, interpretation: 'ADEQUATE' },
    calciumSaturation: { value: 7.0, interpretation: 'BELOW_RANGE' },
  },
  createdBy: 'user-1',
  createdAt: '2026-09-18T09:29:02',
}

const REGISTRO_SMP = {
  ...REGISTRO_BALANCO,
  id: 6,
  method: 'LIMING_SMP_INDEX',
  methodName: 'Calagem pelo índice SMP',
  input: { smpIndex: 6.5, targetPh: 'PH_6_0', limestonePrnt: 100 },
  result: { tabulatedDoseTons: 1.1, dosePerHectareTons: 1.1 },
}

describe('HistoricoCalculos', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resume o balanco de cations pela relacao Ca/Mg', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(pagina([REGISTRO_BALANCO])), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    renderComProviders(<HistoricoCalculos talhaoId={7} />)

    expect(await screen.findByText('Balanço de cátions')).toBeInTheDocument()
    expect(screen.getByText('4,0')).toBeInTheDocument()
    expect(screen.getByText(/relação Ca\/Mg/)).toBeInTheDocument()
  })

  /* CALC-12: o SMP resume pela dose de calcário com duas casas, como o visor mostrou. */
  it('resume a calagem pelo SMP pela dose em t/ha', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(pagina([REGISTRO_SMP])), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    renderComProviders(<HistoricoCalculos talhaoId={7} />)

    expect(await screen.findByText('Calagem (índice SMP)')).toBeInTheDocument()
    expect(screen.getByText('1,10')).toBeInTheDocument()
    expect(screen.getByText(/t\/ha de calcário/)).toBeInTheDocument()
  })

  /* CALC-11: cada cálculo baixa o PDF da recomendação; o histórico inteiro sai em CSV. */
  it('baixa o PDF do cálculo e o CSV do talhão', async () => {
    const usuario = userEvent.setup()
    const fetch = servidor([
      { ...REGISTRO_SMP, reportOrigin: 'laudo.pdf, Lab X, camada de 0 a 20 cm' },
    ])

    renderComProviders(<HistoricoCalculos talhaoId={7} />)

    expect(
      await screen.findByText(/Teores de laudo\.pdf, Lab X, camada de 0 a 20 cm/),
    ).toBeInTheDocument()
    // Padrão dos relatórios: o PDF abre no visor, por Blob.
    await usuario.click(
      screen.getByRole('button', { name: 'Ver PDF do cálculo de Calagem (índice SMP)' }),
    )
    expect(
      await screen.findByRole('dialog', { name: 'recomendacao-calculo-6.pdf' }),
    ).toBeInTheDocument()
    expect(await screen.findByTitle('recomendacao-calculo-6.pdf')).toBeInTheDocument()
    await usuario.keyboard('{Escape}')

    await usuario.click(
      screen.getByRole('button', {
        name: 'Baixar PDF do cálculo de Calagem (índice SMP)',
      }),
    )
    expect(await conteudoSalvo('recomendacao-calculo-6.pdf')).toBe('%PDF')
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/reports/soil-calculations/6/pdf'),
      expect.anything(),
    )

    await usuario.click(screen.getByRole('button', { name: 'Exportar CSV' }))
    expect(await conteudoSalvo('calculos-talhao-7.csv')).toBe(CSV)
  })

  it('download que falha avisa sem sumir com a lista', async () => {
    const usuario = userEvent.setup()
    servidor([REGISTRO_SMP], new Response('erro', { status: 500 }))

    renderComProviders(<HistoricoCalculos talhaoId={7} />)

    await usuario.click(
      await screen.findByRole('button', {
        name: 'Baixar PDF do cálculo de Calagem (índice SMP)',
      }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível baixar o PDF. Tente de novo.',
    )
    expect(screen.getByText('1,10')).toBeInTheDocument()
  })

  /* O backend pagina; sem isso, do 21º cálculo em diante sumia da tela sem aviso. */
  it('pagina o histórico de vinte em vinte', async () => {
    const usuario = userEvent.setup()
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation((entrada) => {
      const url = String(entrada)
      const segunda = url.includes('page=1')
      const registro = { ...REGISTRO_SMP, id: segunda ? 60 : 6 }
      return Promise.resolve(
        new Response(JSON.stringify(pagina([registro], segunda ? 1 : 0, 2, 11)), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    })

    renderComProviders(<HistoricoCalculos talhaoId={7} />)

    expect(
      await screen.findByRole('heading', { name: /Cálculos salvos\s*11/ }),
    ).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/fields/7/agro-calculations?page=0&size=20'),
      expect.anything(),
    )
    expect(screen.getByText(/Página/)).toHaveTextContent('Página 1 de 2')
    await usuario.click(screen.getByRole('button', { name: /Próxima/ }))

    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('page=1&size=20'),
        expect.anything(),
      ),
    )
    expect(await screen.findByText(/Página/)).toHaveTextContent('Página 2 de 2')
    expect(screen.getByRole('button', { name: /Próxima/ })).toBeDisabled()
  })
})
