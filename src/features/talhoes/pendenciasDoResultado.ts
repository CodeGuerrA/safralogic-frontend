import type { ResultadoDaSafra } from '@/api/tipos'

const numero = (v: unknown): number | null => (typeof v === 'number' ? v : null)

export type AcaoDaPendencia = 'custos' | 'colheita' | 'precoEsperado' | 'talhao'

export interface Pendencia {
  readonly chave: 'custo' | 'colheita' | 'preco' | 'precoEsperado' | 'area'
  /** O que falta, dito como tarefa. */
  readonly titulo: string
  /** Por que importa: quais números do resultado dependem disso. */
  readonly efeito: string
  readonly acao: AcaoDaPendencia
}

/**
 * O que falta para a conta da safra fechar, pelo que cada número exige no servidor
 * (`SeasonResult.calculate`): custo por hectare = custo e área; produtividade = sacas e área;
 * custo por saca = custo e sacas; receita = sacas e preço; lucro e lucratividade = receita e
 * custo; ponto de equilíbrio = custo por hectare e preço (o da colheita ou, sem ele, o esperado).
 *
 * Custo parcial conta como pendência: o servidor soma só o que foi informado, então com 1
 * operação de 3 com custo o total existe, mas está incompleto.
 */
export function pendenciasDoResultado(r: ResultadoDaSafra): Pendencia[] {
  const semCusto = numero(r.operationsWithoutCost) ?? 0
  const lista: Pendencia[] = []

  if (semCusto > 0) {
    const nenhum = numero(r.totalCost) === null
    lista.push({
      chave: 'custo',
      titulo:
        semCusto === 1
          ? 'Informe o custo de 1 operação'
          : `Informe o custo de ${semCusto} operações`,
      efeito: nenhum
        ? 'Sem ele não há custo total, por hectare, por saca, lucro, lucratividade nem ponto de equilíbrio.'
        : 'O custo total está parcial: só soma o que já foi informado, e os números abaixo saem errados para menos.',
      acao: 'custos',
    })
  }
  const semColheita = numero(r.harvestedBags) === null
  const semPreco = numero(r.salePricePerBag) === null
  // Sacas e preço se informam no mesmo diálogo: com os dois faltando, é uma pendência só.
  if (semColheita && semPreco) {
    lista.push({
      chave: 'colheita',
      titulo: 'Lance a colheita e o preço da saca',
      efeito:
        'Dão a produtividade, o custo por saca, a receita, o lucro, a lucratividade e o ponto de equilíbrio.',
      acao: 'colheita',
    })
  } else if (semColheita) {
    lista.push({
      chave: 'colheita',
      titulo: 'Lance as sacas colhidas',
      efeito: 'Dão a produtividade, o custo por saca e a receita.',
      acao: 'colheita',
    })
  } else if (semPreco) {
    lista.push({
      chave: 'preco',
      titulo: 'Informe o preço da saca',
      efeito: 'Dá a receita, o lucro, a lucratividade e o ponto de equilíbrio.',
      acao: 'colheita',
    })
  }
  // Antes da colheita e sem nenhum preço, o ponto de equilíbrio não sai; o preço esperado o dá. Com sacas
  // lançadas, a pendência do preço da saca já cobre. Só na safra em andamento: a encerrada é só leitura.
  if (
    r.status === 'ACTIVE' &&
    semColheita &&
    semPreco &&
    numero(r.expectedSalePricePerBag) === null
  ) {
    lista.push({
      chave: 'precoEsperado',
      titulo: 'Informe o preço esperado da saca',
      efeito: 'Dá o ponto de equilíbrio antes da colheita.',
      acao: 'precoEsperado',
    })
  }
  const area = numero(r.areaHectares)
  if (area === null || area <= 0) {
    lista.push({
      chave: 'area',
      titulo: 'Informe a área do talhão',
      efeito: 'Dá o custo por hectare, a produtividade e o ponto de equilíbrio.',
      acao: 'talhao',
    })
  }
  return lista
}
