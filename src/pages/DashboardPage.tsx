import { useMemo, useState } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, LandPlot, TriangleAlert, Users, Warehouse } from 'lucide-react'
import {
  excluirOperacao,
  listarFazendas,
  listarOperacoes,
  listarProdutores,
  listarTalhoes,
  reagendarOperacao,
} from '@/api/recursos'
import { ApiError } from '@/api/client'
import { paraPayloadReagendamento } from '@/features/operacoes/reagendamento'
import type { Operacao, Talhao } from '@/api/tipos'
import { CalendarioOperacoes } from '@/features/operacoes/CalendarioOperacoes'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { LegendaOperacoes } from '@/features/operacoes/LegendaOperacoes'
import { DetalheOperacaoDialog } from '@/features/operacoes/DetalheOperacaoDialog'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'
import { ProximasOperacoes } from '@/features/operacoes/ProximasOperacoes'
import { IndicadorCard } from '@/components/IndicadorCard'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { EstadoErro } from '@/components/EstadoErro'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarArea } from '@/lib/formatadores'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

const hojeIso = () => new Date().toISOString().slice(0, 10)

export function DashboardPage() {
  const [produtores, fazendas, talhoes, operacoes] = useQueries({
    queries: [
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
    ],
  })

  const carregando =
    produtores.isPending || fazendas.isPending || talhoes.isPending || operacoes.isPending
  const erro = produtores.error ?? fazendas.error ?? talhoes.error ?? operacoes.error

  const queryClient = useQueryClient()
  const [erroRemarcacao, setErroRemarcacao] = useState<string | null>(null)
  const [dataNovaOperacao, setDataNovaOperacao] = useState<string | null>(null)
  const [operacaoDetalhada, setOperacaoDetalhada] = useState<Operacao | null>(null)
  const [operacaoEmEdicao, setOperacaoEmEdicao] = useState<Operacao | null>(null)
  const [operacaoParaExcluir, setOperacaoParaExcluir] = useState<Operacao | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!operacaoParaExcluir) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirOperacao(operacaoParaExcluir.id)
      await queryClient.invalidateQueries({ queryKey: ['operacoes'] })
      setOperacaoParaExcluir(null)
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir a operação.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  /**
   * Salva a nova data de uma operação arrastada no calendário.
   *
   * Propaga o erro de propósito: é isso que faz o calendário devolver a pílula
   * ao dia de origem. Engolir aqui deixaria a operação parecendo remarcada numa
   * data que o servidor recusou.
   */
  async function remarcarOperacao(operacaoId: number, quando: Date) {
    setErroRemarcacao(null)
    try {
      await reagendarOperacao(operacaoId, paraPayloadReagendamento(quando))
      await queryClient.invalidateQueries({ queryKey: ['operacoes'] })
    } catch (error) {
      setErroRemarcacao(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível remarcar a operação.',
      )
      throw error
    }
  }

  /*
   * O backend é REST puro e não devolve objeto aninhado: a operação traz
   * fieldId, não o talhão. O join é no cliente, via mapa — mesma estratégia do
   * sistema anterior, agora memoizada em vez de remontada a cada render.
   */
  const talhaoPorId = useMemo(() => {
    const mapa = new Map<number, Talhao>()
    for (const t of talhoes.data ?? []) mapa.set(t.id, t)
    return mapa
  }, [talhoes.data])

  /*
   * Cadeia do detalhe: a operação só guarda fieldId, então fazenda e produtor
   * saem de dois saltos. Tudo já está em memória (as quatro listas alimentam os
   * indicadores e o calendário), então é lookup, não requisição nova.
   */
  const talhaoDaOperacao = operacaoDetalhada
    ? talhaoPorId.get(operacaoDetalhada.fieldId)
    : undefined
  const fazendaDaOperacao = talhaoDaOperacao
    ? (fazendas.data ?? []).find((f) => f.id === talhaoDaOperacao.farmId)
    : undefined
  const produtorDaOperacao = fazendaDaOperacao
    ? (produtores.data ?? []).find((p) => p.id === fazendaDaOperacao.producerId)
    : undefined

  const pendentes = (operacoes.data ?? []).filter((o) => o.status === 'PENDING')
  const atrasadas = pendentes.filter((o) => o.date < hojeIso()).length
  const areaTotal = (talhoes.data ?? []).reduce((s, t) => s + t.area, 0)
  const semTalhao = (fazendas.data ?? []).filter((f) => f.fieldCount === 0).length

  function recarregar() {
    void produtores.refetch()
    void fazendas.refetch()
    void talhoes.refetch()
    void operacoes.refetch()
  }

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o painel"
        erro={erro}
        aoTentarDeNovo={recarregar}
      />
    )
  }

  return (
    <div className="space-y-6">
      <CabecalhoPagina titulo="Agendamento" />
      {/*
        Indicadores com detalhe: o número sozinho informa pouco. "12 fazendas"
        vira acionável quando diz que 3 estão sem talhão cadastrado.
      */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <IndicadorCard
          indice={0}
          rotulo="Produtores"
          valor={produtores.data?.length}
          icone={Users}
          carregando={carregando}
        />
        <IndicadorCard
          indice={1}
          rotulo="Fazendas"
          valor={fazendas.data?.length}
          detalhe={semTalhao > 0 ? `${semTalhao} sem talhão cadastrado` : undefined}
          icone={Warehouse}
          carregando={carregando}
        />
        <IndicadorCard
          indice={2}
          rotulo="Talhões"
          valor={talhoes.data?.length}
          detalhe={areaTotal > 0 ? `${formatarArea(areaTotal)} no total` : undefined}
          icone={LandPlot}
          carregando={carregando}
        />
        <IndicadorCard
          indice={3}
          rotulo="Operações pendentes"
          valor={pendentes.length}
          detalhe={atrasadas > 0 ? `${atrasadas} com data vencida` : undefined}
          icone={atrasadas > 0 ? TriangleAlert : CalendarClock}
          destaque={atrasadas > 0}
          carregando={carregando}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* Calendário */}
        <Card className="p-4 sm:p-5">
          {carregando ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-56" />
              <Skeleton className="h-[520px] w-full" />
            </div>
          ) : (
            <>
              {(operacoes.data ?? []).length === 0 && (
                <p className="text-muted-foreground border-border mb-4 rounded-lg border border-dashed px-4 py-3 text-sm">
                  Nenhuma operação agendada ainda. As que você criar aparecem no
                  calendário abaixo.
                </p>
              )}

              {erroRemarcacao && (
                <div
                  role="alert"
                  className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mb-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{erroRemarcacao}</span>
                </div>
              )}

              <CalendarioOperacoes
                operacoes={operacoes.data ?? []}
                talhaoPorId={talhaoPorId}
                aoRemarcar={remarcarOperacao}
                aoClicarData={setDataNovaOperacao}
                aoClicarOperacao={(id) =>
                  setOperacaoDetalhada(
                    (operacoes.data ?? []).find((o) => o.id === id) ?? null,
                  )
                }
              />

              <div className="border-border mt-4 border-t pt-4">
                <LegendaOperacoes />
              </div>
            </>
          )}
        </Card>

        {/* Próximas operações */}
        <Card className="h-fit">
          <CardHeader>
            <h2 className="font-semibold">Próximas operações</h2>
            {!carregando && pendentes.length > 0 && (
              <Badge>{pendentes.length}</Badge>
            )}
          </CardHeader>

          <ProximasOperacoes
            operacoes={operacoes.data}
            talhaoPorId={talhaoPorId}
            carregando={carregando}
          />
        </Card>
      </div>

      {/*
        Sem fieldId: aqui o calendário é de todos os talhões, então quem escolhe
        é o usuário, dentro do próprio diálogo.
      */}
      {/*
        Um modal por vez: acionar "Editar" fecha o detalhe e só então abre o
        formulário. Empilhar dois diálogos do Radix embaralha foco e trava de
        rolagem, e o sistema antigo também trocava um pelo outro.
      */}
      <DetalheOperacaoDialog
        operacao={operacaoDetalhada}
        talhao={talhaoDaOperacao}
        fazenda={fazendaDaOperacao}
        produtor={produtorDaOperacao}
        aoFechar={() => setOperacaoDetalhada(null)}
        aoEditar={() => {
          setOperacaoEmEdicao(operacaoDetalhada)
          setOperacaoDetalhada(null)
        }}
        aoExcluir={() => {
          setOperacaoParaExcluir(operacaoDetalhada)
          setOperacaoDetalhada(null)
        }}
      />

      {/* Em edição o talhão já é conhecido, então o diálogo não pergunta. */}
      {operacaoEmEdicao && (
        <OperacaoFormDialog
          aberto
          aoMudarAberto={(aberto) => {
            if (!aberto) setOperacaoEmEdicao(null)
          }}
          operacao={operacaoEmEdicao}
          fieldId={operacaoEmEdicao.fieldId}
          cicloAtivoId={
            operacaoEmEdicao.cycleId ? Number(operacaoEmEdicao.cycleId) : null
          }
          aoSalvar={() => setOperacaoEmEdicao(null)}
        />
      )}

      <ConfirmacaoExclusao
        aberto={operacaoParaExcluir !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) setOperacaoParaExcluir(null)
        }}
        titulo="Excluir operação"
        descricao={
          <>
            Deseja realmente excluir esta operação de{' '}
            <strong>{operacaoParaExcluir ? APARENCIA_OPERACAO[operacaoParaExcluir.type].rotulo : ''}</strong>?
            Esta ação não pode ser desfeita.
          </>
        }
        aoConfirmar={confirmarExclusao}
        excluindo={excluindo}
        erro={erroExclusao}
      />

      <OperacaoFormDialog
        aberto={dataNovaOperacao !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) setDataNovaOperacao(null)
        }}
        talhoes={talhoes.data ?? []}
        fazendas={fazendas.data ?? []}
        dataInicial={dataNovaOperacao ?? undefined}
        aoSalvar={() => setDataNovaOperacao(null)}
      />
    </div>
  )
}
