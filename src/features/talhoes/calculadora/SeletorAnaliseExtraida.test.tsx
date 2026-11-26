import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { SeletorAnaliseExtraida } from './SeletorAnaliseExtraida'
import * as recursos from '@/api/recursos'
import type { AnaliseSolo, CamadaAnalise } from '@/api/tipos'

const ANALISE_EXTRAIDA: AnaliseSolo = {
  id: 7, fieldId: 1, fileName: 'laudo.pdf', objectKey: 'k',
  extractionStatus: 'EXTRACTED', labName: 'Lab X', createdAt: '2026-08-27T10:00:00',
}

const ANALISE_PENDENTE: AnaliseSolo = {
  id: 8, fieldId: 1, fileName: 'pendente.pdf', objectKey: 'k2',
  extractionStatus: 'PENDING', createdAt: '2026-08-27T10:00:00',
}

const CAMADA: CamadaAnalise = {
  id: 1, rowIndex: 0, depthFromCm: 0, depthToCm: 20,
  calcium: 2.5, magnesium: 1.2, potassium: 0.2992,
  aluminum: 0.4, potentialAcidity: 6, clayPercent: 35,
  consistencyStatus: 'OK', maxDivergencePct: 0,
}

describe('SeletorAnaliseExtraida', () => {
  afterEach(() => vi.restoreAllMocks())

  /* B3: sem laudo lido, a seção diz isso e leva para enviar o laudo (nada de sumir). */
  it('semAnaliseExtraida_dizQueNaoHaLaudoELevaParaEnviar', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_PENDENTE])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    expect(await screen.findByText('Nenhum laudo lido neste talhão')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Enviar laudo' })).toHaveAttribute(
      'href',
      '/talhoes/1?aba=laudos',
    )
    expect(document.querySelector('select')).toBeNull()
  })

  /* B3: a lista que falha avisa e oferece "Tentar de novo" e "Digitar os teores à mão". */
  it('listaDeLaudosQueFalha_avisaETentaDeNovo', async () => {
    const lista = vi
      .spyOn(recursos, 'listarAnalisesSolo')
      .mockRejectedValueOnce(new Error('rede'))
      .mockResolvedValue([ANALISE_EXTRAIDA])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    expect(await screen.findByText('Não deu para buscar os laudos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Digitar os teores à mão' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByLabelText(/Preencher a partir de um laudo/i)).toBeInTheDocument()
    expect(lista).toHaveBeenCalledTimes(2)
  })

  it('listaDeLaudosQueFalha_digitarAMaoEncerraOAviso', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockRejectedValue(new Error('rede'))

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Digitar os teores à mão' }))

    expect(screen.queryByText('Não deu para buscar os laudos')).not.toBeInTheDocument()
    expect(screen.getByText('Os teores serão digitados à mão.')).toBeInTheDocument()
  })

  it('carregando_mostraEsqueletoDaMesmaAltura', () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockReturnValue(new Promise(() => undefined))

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    expect(screen.getByRole('status', { name: 'Buscando os laudos do talhão' })).toBeInTheDocument()
  })

  /* M4: trocar de laudo limpa a camada escolhida; o seletor não mostra a escolha do laudo anterior. */
  it('trocarDeLaudo_limpaACamadaEscolhida', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([
      ANALISE_EXTRAIDA,
      { ...ANALISE_EXTRAIDA, id: 9, fileName: 'outro.pdf', createdAt: '2026-08-28T10:00:00' },
    ])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      CAMADA,
      { ...CAMADA, rowIndex: 1, depthFromCm: 20, depthToCm: 40 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )
    const laudo = await screen.findByLabelText(/Preencher a partir de um laudo/i)
    await userEvent.selectOptions(laudo, '7')
    await userEvent.selectOptions(await screen.findByLabelText(/Profundidade/i), '1')
    expect(screen.getByLabelText(/Profundidade/i)).toHaveValue('1')

    await userEvent.selectOptions(laudo, '9')

    await waitFor(() => expect(screen.getByLabelText(/Profundidade/i)).toHaveValue(''))
  })

  /* Com muitos laudos, o mais recente vem primeiro. */
  it('laudos_doMaisRecenteAoMaisAntigo', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([
      { ...ANALISE_EXTRAIDA, id: 1, fileName: 'a-antigo.pdf', createdAt: '2026-01-01T10:00:00' },
      { ...ANALISE_EXTRAIDA, id: 2, fileName: 'b-novo.pdf', createdAt: '2026-06-01T10:00:00' },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    const opcoes = within(await screen.findByLabelText(/Preencher a partir de um laudo/i)).getAllByRole('option')
    expect(opcoes[1]).toHaveTextContent('b-novo.pdf')
  })

  /* Laudo revisado é a leitura conferida pelo agrônomo: continua disponível na calculadora. */
  it('laudoRevisado_apareceNoSeletor', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([
      { ...ANALISE_EXTRAIDA, extractionStatus: 'REVIEWED', reviewedAt: '2026-09-28T10:00:00' },
      ANALISE_PENDENTE,
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    const seletor = await screen.findByLabelText(/Preencher a partir de um laudo/i)
    expect(within(seletor).getByRole('option', { name: /laudo\.pdf/ })).toBeInTheDocument()
    expect(within(seletor).queryByRole('option', { name: /pendente\.pdf/ })).toBeNull()
  })

  it('escolherAnalise_camadaUnica_preencheSemPedirProfundidade', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([CAMADA])
    const aoEscolher = vi.fn()

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={aoEscolher} />,
    )

    const seletor = await screen.findByLabelText(/Preencher a partir de um laudo/i)
    await userEvent.selectOptions(seletor, '7')

    await waitFor(() => expect(aoEscolher).toHaveBeenCalledWith(CAMADA, 'laudo.pdf'))
    expect(await screen.findByText('Camada')).toBeInTheDocument()
    expect(screen.getByText('laudo.pdf', { selector: 'dd' })).toBeInTheDocument()
  })

  it('escolherAnalise_duasCamadas_pedeProfundidadeAntesDePreencher', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      CAMADA, { ...CAMADA, rowIndex: 1, depthFromCm: 20, depthToCm: 40, potassium: 0.1407 },
    ])
    const aoEscolher = vi.fn()

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={aoEscolher} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    const profundidade = await screen.findByLabelText(/Profundidade/i)
    expect(aoEscolher).not.toHaveBeenCalled()

    await userEvent.selectOptions(profundidade, '1')
    await waitFor(() =>
      expect(aoEscolher).toHaveBeenCalledWith(
        expect.objectContaining({ depthFromCm: 20, potassium: 0.1407 }), 'laudo.pdf'))
  })

  /**
   * Laudo do Sul: linhas são amostras numeradas, sem profundidade. Antes o
   * seletor mostrava "undefined–undefined cm" cinco vezes.
   */
  it('linhaSemProfundidade_mostraORotuloDaAmostra', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      // Ligadas a este talhão (EXT-09): no laudo de várias amostras, só elas aparecem.
      { id: 100, rowIndex: 0, sampleLabel: '122913/19', calcium: 11.8, potassium: 0.6036, fieldId: 1 },
      { id: 101, rowIndex: 1, sampleLabel: '122914/19', calcium: 15.0, potassium: 1.0486, fieldId: 1 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    expect(await screen.findByRole('option', { name: '122913/19' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: '122914/19' })).toBeInTheDocument()
    expect(screen.queryByText(/undefined/i)).not.toBeInTheDocument()
  })

  it('linhaSemProfundidadeNemRotulo_usaAOrdemDaLinha', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      { id: 102, rowIndex: 0, calcium: 1, fieldId: 1 },
      { id: 103, rowIndex: 1, calcium: 2, fieldId: 1 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    expect(await screen.findByRole('option', { name: 'Linha 1' })).toBeInTheDocument()
    expect(screen.queryByText(/undefined/i)).not.toBeInTheDocument()
  })

  /* EXT-09: amostra de outro talhão (ou sem ligação) não entra na calculadora deste. */
  it('laudoDeVariasAmostras_soMostraAsLigadasAEsteTalhao', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      { id: 104, rowIndex: 0, sampleLabel: '122913/19', calcium: 11.8, fieldId: 2 },
      { id: 105, rowIndex: 1, sampleLabel: '122914/19', calcium: 15.0 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    expect(
      await screen.findByText(/nenhuma está ligada a este talhão/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '122913/19' })).not.toBeInTheDocument()
  })

  it('camadaDivergente_avisaAntesDeCalcular', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      { ...CAMADA, consistencyStatus: 'DIVERGENT', maxDivergencePct: 12.5 },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )

    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent(/não batem com os que o laudo declara/i)
    expect(aviso).toHaveTextContent(/12.5%/)
  })

  /*
   * Caso do critério do EXT-01: Al lido com o valor da coluna vizinha. SB, T e
   * V% batem; só o m% diverge, e é ele que aponta a coluna a reler.
   */
  it('camadaComDetalhe_apontaOIndiceSuspeitoComRecalculadoELaudo', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      {
        ...CAMADA,
        consistencyStatus: 'DIVERGENT',
        maxDivergencePct: 23.539,
        indexChecks: [
          { index: 'SUM_OF_BASES', calculated: 0.55, declared: 0.55, divergencePct: 0, status: 'OK' },
          { index: 'TOTAL_CEC', calculated: 5.75, declared: 5.75, divergencePct: 0, status: 'OK' },
          { index: 'BASE_SATURATION', calculated: 9.57, declared: 9.6, divergencePct: 0.36, status: 'OK' },
          {
            index: 'ALUMINUM_SATURATION',
            calculated: 90.43,
            declared: 73.2,
            divergencePct: 23.539,
            status: 'DIVERGENT',
          },
        ],
      },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )
    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent(/0–20 cm/)
    expect(aviso).toHaveTextContent(/saturação por alumínio \(m%\)/i)
    expect(aviso).toHaveTextContent(/90,43%/)
    expect(aviso).toHaveTextContent(/73,2%/)
    expect(aviso).toHaveTextContent(/Releia o alumínio trocável/)
    expect(aviso).not.toHaveTextContent(/soma de bases/i)
  })

  it('duasCamadasDivergentes_listaCadaUmaComSeuIndice', async () => {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue([
      {
        ...CAMADA,
        consistencyStatus: 'DIVERGENT',
        indexChecks: [
          { index: 'ALUMINUM_SATURATION', calculated: 90.43, declared: 73.2, status: 'DIVERGENT' },
        ],
      },
      {
        ...CAMADA,
        rowIndex: 1,
        depthFromCm: 20,
        depthToCm: 40,
        consistencyStatus: 'DIVERGENT',
        indexChecks: [
          { index: 'SUM_OF_BASES', calculated: 4.0, declared: 9.9, status: 'DIVERGENT' },
        ],
      },
    ])

    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )
    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')

    const itens = within(await screen.findByRole('alert')).getAllByRole('listitem')
    expect(itens).toHaveLength(2)
    expect(itens[0]).toHaveTextContent(/0–20 cm/)
    expect(itens[1]).toHaveTextContent(/20–40 cm/)
    expect(itens[1]).toHaveTextContent(/soma de bases/i)
    expect(itens[1]).toHaveTextContent(/Releia Ca, Mg e K/)
  })

  async function abrirLaudoCom(camadas: CamadaAnalise[]) {
    vi.spyOn(recursos, 'listarAnalisesSolo').mockResolvedValue([ANALISE_EXTRAIDA])
    vi.spyOn(recursos, 'listarCamadasAnalise').mockResolvedValue(camadas)
    renderComProviders(
      <SeletorAnaliseExtraida idPrefixo="t" talhaoId={1} aoEscolherCamada={vi.fn()} />,
    )
    await userEvent.selectOptions(
      await screen.findByLabelText(/Preencher a partir de um laudo/i), '7')
    return screen.findByRole('alert')
  }

  /* Critério do EXT-02: K 117 mg/dm³ lido como cmolc/dm³. */
  it('valorForaDaFaixa_mostraValorLimiteEUnidadeProvavel', async () => {
    const aviso = await abrirLaudoCom([
      {
        ...CAMADA,
        potassium: 117,
        consistencyStatus: 'OUT_OF_RANGE',
        outOfRangeValues: [
          { attribute: 'POTASSIUM', value: 117, minimum: 0, maximum: 3, suspectedUnits: ['MG_DM3'] },
        ],
      },
    ])

    expect(aviso).toHaveTextContent(/fora da faixa/i)
    expect(aviso).toHaveTextContent(
      /0–20 cm: potássio \(K\) lido como 117 cmolc\/dm³, acima do máximo plausível de 3 cmolc\/dm³/,
    )
    expect(aviso).toHaveTextContent(/O laudo pode estar em mg\/dm³/)
    // Não é erro garantido: solo extremo real também passa dos limites.
    expect(aviso).toHaveTextContent(/solos orgânicos, calcários ou sódicos/i)
  })

  it('valorForaDaFaixa_duasUnidadesProvaveis_citaAsDuas', async () => {
    const aviso = await abrirLaudoCom([
      {
        ...CAMADA,
        consistencyStatus: 'OUT_OF_RANGE',
        outOfRangeValues: [
          {
            attribute: 'POTASSIUM', value: 4.5, minimum: 0, maximum: 3,
            suspectedUnits: ['MMOLC_DM3', 'MG_DM3'],
          },
        ],
      },
    ])

    expect(aviso).toHaveTextContent(/O laudo pode estar em mmolc\/dm³ ou mg\/dm³/)
  })

  /* Vírgula perdida: nenhuma unidade explica, então o texto manda reler o valor. */
  it('valorForaDaFaixa_semUnidadeProvavel_pedeParaRelerOValor', async () => {
    const aviso = await abrirLaudoCom([
      {
        ...CAMADA,
        consistencyStatus: 'OUT_OF_RANGE',
        outOfRangeValues: [
          { attribute: 'PH_WATER', value: 54, minimum: 3, maximum: 10, suspectedUnits: [] },
          { attribute: 'SMP_INDEX', value: 2.5, minimum: 3, maximum: 7.5, suspectedUnits: [] },
        ],
      },
    ])

    expect(aviso).toHaveTextContent(/pH em água lido como 54, acima do máximo plausível de 10\./)
    expect(aviso).toHaveTextContent(/índice SMP lido como 2,5, abaixo do mínimo plausível de 3\./)
    expect(aviso).toHaveTextContent(/Releia o valor no laudo/)
    expect(aviso).not.toHaveTextContent(/pode estar em/)
  })

  /* Um aviso só, com o valor impossível antes da divergência que ele explica. */
  it('foraDaFaixaEDivergente_umAvisoComAFaixaPrimeiro', async () => {
    const aviso = await abrirLaudoCom([
      {
        ...CAMADA,
        consistencyStatus: 'OUT_OF_RANGE',
        outOfRangeValues: [
          { attribute: 'POTASSIUM', value: 117, minimum: 0, maximum: 3, suspectedUnits: ['MG_DM3'] },
        ],
        indexChecks: [
          { index: 'SUM_OF_BASES', calculated: 120.7, declared: 4.0, status: 'DIVERGENT' },
        ],
      },
    ])

    expect(screen.getAllByRole('alert')).toHaveLength(1)
    const itens = within(aviso).getAllByRole('listitem')
    expect(itens).toHaveLength(2)
    expect(itens[0]).toHaveTextContent(/potássio \(K\)/)
    expect(itens[1]).toHaveTextContent(/soma de bases/i)
  })
})
