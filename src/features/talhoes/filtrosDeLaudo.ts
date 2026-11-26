import type { AnaliseSolo, StatusExtracao } from '@/api/tipos'
import {
  filtrosUteis,
  opcoesComItens,
  type FiltroDaLista,
  type OrdenacaoDaLista,
} from '@/components/filtrosDaLista'
import { filtroDeAno } from '@/components/filtrosDeData'

/*
 * Filtros e ordens da lista de laudos do talhão. A situação da leitura mora aqui também:
 * o selo da linha e a opção do filtro dizem a mesma palavra porque leem a mesma tabela.
 */

/** Situação da leitura automática, em texto — a cor só reforça. */
export const LEITURA_DO_LAUDO: Record<
  StatusExtracao,
  { rotulo: string; variante: 'default' | 'success' | 'warning' | 'destructive' }
> = {
  PENDING: { rotulo: 'Lendo', variante: 'default' },
  EXTRACTED: { rotulo: 'A revisar', variante: 'warning' },
  REVIEWED: { rotulo: 'Revisada', variante: 'success' },
  FAILED: { rotulo: 'Não lida', variante: 'destructive' },
}

const SEM_LEITURA = 'sem-leitura'
const situacaoDoLaudo = (a: AnaliseSolo) => a.extractionStatus ?? SEM_LEITURA

export const ORDENACOES_DE_LAUDO: readonly OrdenacaoDaLista<AnaliseSolo>[] = [
  {
    valor: 'recente',
    rotulo: 'Mais recente',
    comparar: (a, b) => b.createdAt.localeCompare(a.createdAt),
  },
  {
    valor: 'antigo',
    rotulo: 'Mais antigo',
    comparar: (a, b) => a.createdAt.localeCompare(b.createdAt),
  },
  {
    valor: 'nome',
    rotulo: 'Nome A–Z',
    comparar: (a, b) => a.fileName.localeCompare(b.fileName, 'pt-BR', { numeric: true }),
  },
]

/** Situação da leitura (a mesma do selo da linha) e ano do envio; só o que existe na lista. */
export function criarFiltrosDeLaudo(
  dados: readonly AnaliseSolo[] | undefined,
): FiltroDaLista<AnaliseSolo>[] {
  return filtrosUteis<AnaliseSolo>([
    {
      id: 'situacao',
      rotulo: 'Situação',
      todas: 'Todas as situações',
      opcoes: opcoesComItens(
        [
          ...(Object.keys(LEITURA_DO_LAUDO) as StatusExtracao[]).map((s) => ({
            valor: s,
            rotulo: LEITURA_DO_LAUDO[s].rotulo,
          })),
          { valor: SEM_LEITURA, rotulo: 'Sem leitura' },
        ],
        dados ?? [],
        (a, valor) => situacaoDoLaudo(a) === valor,
      ),
      valorDe: situacaoDoLaudo,
    },
    filtroDeAno({ dados, dataDe: (a) => a.createdAt.slice(0, 10) }),
  ])
}
