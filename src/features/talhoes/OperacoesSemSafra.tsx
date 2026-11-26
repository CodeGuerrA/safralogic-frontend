import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listarOperacoes } from '@/api/recursos'
import type { Fazenda, Operacao, Talhao } from '@/api/tipos'
import { TabelaDados } from '@/components/TabelaDados'
import { Secao } from '@/components/Secao'
import { COLUNAS_DE_OPERACAO } from '@/features/operacoes/colunasDeOperacao'
import { DetalheOperacaoDialog } from '@/features/operacoes/DetalheOperacaoDialog'
import { operacoesSemSafra } from './safras'
import {
  ORDENACOES_DE_OPERACAO,
  criarFiltrosDeOperacao,
} from '@/features/operacoes/filtrosDeOperacao'

/**
 * Operações antigas do talhão, de antes de as safras existirem. Não pertencem a nenhuma
 * safra, então não entram em nenhuma lista dela: ficam aqui, com o nome escrito, só para
 * leitura. Some quando não há nenhuma (o caso de todo registro novo).
 */
export function OperacoesSemSafra({
  talhaoId,
  talhao,
  fazenda,
}: {
  readonly talhaoId: number
  readonly talhao?: Talhao
  readonly fazenda?: Fazenda
}) {
  // A mesma chave das listas do talhão: não faz requisição a mais.
  const operacoes = useQuery({ queryKey: ['operacoes'], queryFn: listarOperacoes })
  const [aberta, setAberta] = useState<Operacao | null>(null)
  const antigas = useMemo(
    () =>
      operacoesSemSafra(operacoes.data, talhaoId).sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    [operacoes.data, talhaoId],
  )

  const filtros = useMemo(() => criarFiltrosDeOperacao(antigas), [antigas])

  if (antigas.length === 0) return null
  return (
    // Já está dentro da superfície da aba: uma Superficie aqui seria caixa dentro de caixa, e a
    // sangria da tabela (-12 px) saía do corte da caixa, cortando o botão da 1ª coluna.
    <div className="border-border mt-6 border-t pt-6">
      <Secao titulo="Sem safra" contagem={antigas.length}>
        <TabelaDados
          dados={antigas}
          colunas={COLUNAS_DE_OPERACAO}
          carregando={false}
          placeholderBusca="Buscar por tipo ou data"
          chaveUrl="sem"
          filtros={filtros}
          ordenacoes={ORDENACOES_DE_OPERACAO}
          substantivo={{ feminino: true, singular: 'operação', plural: 'operações' }}
          aoClicarLinha={setAberta}
          vazio={{ titulo: 'Nenhuma operação sem safra', descricao: '' }}
        />
        <DetalheOperacaoDialog
          operacao={aberta}
          talhao={talhao}
          fazenda={fazenda}
          aoFechar={() => setAberta(null)}
          somenteLeitura
        />
      </Secao>
    </div>
  )
}
