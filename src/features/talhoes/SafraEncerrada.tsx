import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listarOperacoesDaSafra, listarVisitasDaSafra } from '@/api/recursos'
import type { Ciclo, Fazenda, Operacao, Talhao, Visita } from '@/api/tipos'
import { TabelaDados } from '@/components/TabelaDados'
import { EstadoErro } from '@/components/EstadoErro'
import { COLUNAS_DE_OPERACAO_SEM_ATRASO } from '@/features/operacoes/colunasDeOperacao'
import { DetalheOperacaoDialog } from '@/features/operacoes/DetalheOperacaoDialog'
import { COLUNAS_DE_VISITA } from '@/features/visitas/colunasDeVisita'
import { VisitaDetalheDialog } from '@/features/visitas/VisitaDetalheDialog'
import {
  ORDENACOES_DE_OPERACAO,
  criarFiltrosDeOperacao,
} from '@/features/operacoes/filtrosDeOperacao'
import {
  ORDENACOES_DE_VISITA,
  criarFiltrosDeVisita,
} from '@/features/visitas/filtrosDeVisita'

/*
 * Histórico de uma safra encerrada: as mesmas colunas das listas do talhão, sem
 * nenhuma ação de criar, editar ou excluir. O aviso de só leitura fica escrito no
 * seletor de safra, logo acima.
 */

export function OperacoesDaSafraEncerrada({
  safra,
  talhao,
  fazenda,
}: {
  readonly safra: Ciclo
  readonly talhao?: Talhao
  readonly fazenda?: Fazenda
}) {
  const operacoes = useQuery({
    queryKey: ['operacoes-da-safra', safra.id],
    queryFn: () => listarOperacoesDaSafra(safra.id),
  })
  const [aberta, setAberta] = useState<Operacao | null>(null)
  const ordenadas = useMemo(
    () => (operacoes.data ?? []).slice().sort((a, b) => b.date.localeCompare(a.date)),
    [operacoes.data],
  )

  // Safra encerrada: o prazo não corre mais, então não há "Atrasada".
  const filtros = useMemo(() => criarFiltrosDeOperacao(ordenadas, false), [ordenadas])

  if (operacoes.isError) {
    return (
      <EstadoErro
        titulo="Não deu para carregar as operações da safra"
        erro={operacoes.error}
        aoTentarDeNovo={() => void operacoes.refetch()}
      />
    )
  }
  return (
    <>
      <TabelaDados
        dados={ordenadas}
        colunas={COLUNAS_DE_OPERACAO_SEM_ATRASO}
        carregando={operacoes.isPending}
        placeholderBusca="Buscar por tipo ou data"
        chaveUrl="op"
        filtros={filtros}
        ordenacoes={ORDENACOES_DE_OPERACAO}
        substantivo={{ feminino: true, singular: 'operação', plural: 'operações' }}
        aoClicarLinha={setAberta}
        vazio={{
          titulo: 'Nenhuma operação nesta safra',
          descricao: 'Esta safra foi encerrada sem operações registradas.',
        }}
      />
      <DetalheOperacaoDialog
        operacao={aberta}
        talhao={talhao}
        fazenda={fazenda}
        aoFechar={() => setAberta(null)}
        somenteLeitura
      />
    </>
  )
}

export function VisitasDaSafraEncerrada({ safra }: { readonly safra: Ciclo }) {
  const visitas = useQuery({
    queryKey: ['visitas-da-safra', safra.id],
    queryFn: () => listarVisitasDaSafra(safra.id),
  })
  const [aberta, setAberta] = useState<Visita | null>(null)
  const ordenadas = useMemo(
    () =>
      (visitas.data ?? [])
        .slice()
        .sort((a, b) =>
          `${b.date}${b.horaInicio}`.localeCompare(`${a.date}${a.horaInicio}`),
        ),
    [visitas.data],
  )

  const filtros = useMemo(() => criarFiltrosDeVisita(ordenadas), [ordenadas])

  if (visitas.isError) {
    return (
      <EstadoErro
        titulo="Não deu para carregar as visitas da safra"
        erro={visitas.error}
        aoTentarDeNovo={() => void visitas.refetch()}
      />
    )
  }
  return (
    <>
      <TabelaDados
        dados={ordenadas}
        colunas={COLUNAS_DE_VISITA}
        carregando={visitas.isPending}
        placeholderBusca="Buscar por título ou data"
        chaveUrl="vis"
        filtros={filtros}
        ordenacoes={ORDENACOES_DE_VISITA}
        substantivo={{ feminino: true, singular: 'visita', plural: 'visitas' }}
        aoClicarLinha={setAberta}
        vazio={{
          titulo: 'Nenhuma visita nesta safra',
          descricao: 'Esta safra foi encerrada sem visitas registradas.',
        }}
      />
      <VisitaDetalheDialog
        visita={aberta}
        nomeDaSafra={safra.name}
        aoFechar={() => setAberta(null)}
        somenteLeitura
      />
    </>
  )
}
