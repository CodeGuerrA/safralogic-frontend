import { lazy, Suspense, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { CalendarPlus, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '@/data/erro-da-api'
import { fazendasOptions } from '@/features/fazendas/data/consultas'
import { operacoesOptions, type Operacao } from '@/features/operacoes/data/consultas'
import {
  useAtualizarListaDeOperacoes,
  useAtualizarOperacoes,
  useExcluirOperacao,
  useReagendarOperacao,
  useRestaurarOperacao,
} from '@/features/operacoes/data/gravacoes'
import { produtoresOptions } from '@/features/produtores/data/consultas'
import { talhoesOptions, type Talhao } from '@/features/talhoes/data/lista'
import { remarcarComAviso } from '@/features/operacoes/avisoRemarcacao'
import { paraPayloadReagendamento } from '@/features/operacoes/reagendamento'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { LegendaOperacoes } from '@/features/operacoes/LegendaOperacoes'
import { DetalheOperacaoDialog } from '@/features/operacoes/DetalheOperacaoDialog'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'
import { useSituacaoOperacao } from '@/features/operacoes/useSituacaoOperacao'
import { AgendaOperacoes } from '@/features/operacoes/AgendaOperacoes'
import { VisitasDeTodosTalhoes } from '@/features/visitas/VisitasDeTodosTalhoes'
import { useCelular } from '@/lib/useCelular'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { EstadoErro } from '@/components/EstadoErro'
import { Secao } from '@/components/Secao'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Superficie } from '@/components/ui/superficie'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { diasEntre, hojeIso } from '@/lib/datas'
import { plural } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { avisarExclusaoComDesfazer } from '@/lib/desfazerExclusao'

/*
 * O calendário do mês é a visão de abertura (pedido do Carlos, 14/10/2026); a
 * agenda em lista fica em "Ver a agenda". Continua sob demanda (lazy) para não
 * pesar nas outras telas.
 */
const CalendarioOperacoes = lazy(() =>
  import('@/features/operacoes/CalendarioOperacoes').then((m) => ({
    default: m.CalendarioOperacoes,
  })),
)

/** Ordem da agenda: dia e, dentro do dia, a hora. */
const porDataEHora = (a: Operacao, b: Operacao) =>
  `${a.date} ${a.hora}`.localeCompare(`${b.date} ${b.hora}`)

function Indicador({
  rotulo,
  valor,
  apoio,
  alerta = false,
  destaque = false,
  className,
}: {
  readonly rotulo: string
  readonly valor: number | undefined
  readonly apoio: string
  readonly alerta?: boolean
  /** O número que responde "o que faço hoje": maior; os outros ficam densos ao lado. */
  readonly destaque?: boolean
  readonly className?: string
}) {
  return (
    <div className={cn(destaque ? 'p-5' : 'px-4 py-5', 'border-border', className)}>
      <p
        className={cn(
          'text-meta',
          alerta ? 'text-destructive-strong font-medium' : 'text-muted-foreground',
        )}
      >
        {rotulo}
      </p>
      <p
        className={cn(
          'mt-1 font-semibold tabular-nums',
          destaque ? 'text-numero' : 'text-titulo',
        )}
      >
        {valor ?? '–'}
      </p>
      <p className="text-meta text-muted-foreground mt-1">{apoio}</p>
    </div>
  )
}

type Visao = 'agenda' | 'mes' | 'visitas'

/** Sem escolha na URL, o mês abre no tablet e no computador e a agenda no celular. */
function visaoAberta(visao: string | null, celular: boolean): Visao {
  if (visao === 'mes' || visao === 'agenda' || visao === 'visitas') return visao
  return celular ? 'agenda' : 'mes'
}

export function DashboardPage() {
  const [produtores, fazendas, talhoes, operacoes] = useQueries({
    queries: [
      produtoresOptions(),
      fazendasOptions(),
      talhoesOptions(),
      operacoesOptions(),
    ],
  })

  const carregando =
    produtores.isPending || fazendas.isPending || talhoes.isPending || operacoes.isPending
  const erro = produtores.error ?? fazendas.error ?? talhoes.error ?? operacoes.error

  const excluir = useExcluirOperacao()
  const restaurar = useRestaurarOperacao()
  const reagendar = useReagendarOperacao()
  const atualizarOperacoes = useAtualizarOperacoes()
  const atualizarListaDeOperacoes = useAtualizarListaDeOperacoes()
  const [erroRemarcacao, setErroRemarcacao] = useState<string | null>(null)
  const [dataNovaOperacao, setDataNovaOperacao] = useState<string | null>(null)
  const [operacaoDetalhada, setOperacaoDetalhada] = useState<Operacao | null>(null)
  const situacao = useSituacaoOperacao()
  const [operacaoEmEdicao, setOperacaoEmEdicao] = useState<Operacao | null>(null)
  const [operacaoParaExcluir, setOperacaoParaExcluir] = useState<Operacao | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!operacaoParaExcluir) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluir.mutateAsync(operacaoParaExcluir.id)
      setOperacaoParaExcluir(null)
      const { id, type } = operacaoParaExcluir
      avisarExclusaoComDesfazer({
        titulo: 'Operação excluída',
        descricao: APARENCIA_OPERACAO[type].rotulo,
        restaurar: () => restaurar.mutateAsync(id),
        aoRestaurar: atualizarListaDeOperacoes,
        tituloRestaurado: 'Operação restaurada',
      })
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir a operação.',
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
      const operacao = operacoes.data?.find((o) => o.id === operacaoId)
      const novo = paraPayloadReagendamento(quando)
      if (operacao) {
        await remarcarComAviso({
          operacao,
          talhao: talhaoPorId.get(operacao.fieldId),
          novo,
          reagendar: (id, dados) => reagendar.mutateAsync({ id, dados }),
          atualizar: atualizarOperacoes,
        })
      } else {
        await reagendar.mutateAsync({ id: operacaoId, dados: novo })
        await atualizarOperacoes()
      }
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

  const [parametros, setParametros] = useSearchParams()
  /*
   * O mês é a tela inicial no tablet e no computador (pedido do Carlos, 14/10). No
   * celular o dia da grade tem ~41 px e a operação não cabe no toque de 44 px: lá a
   * agenda abre primeiro, e o mês continua a um toque em "Ver o mês".
   */
  const celular = useCelular()
  const visao = visaoAberta(parametros.get('visao'), celular)
  // Empilha histórico de propósito: o Voltar do navegador volta da visão do mês para a agenda.
  const trocarVisao = (nova: string) =>
    setParametros(
      (atuais) => {
        const novos = new URLSearchParams(atuais)
        novos.set('visao', nova)
        return novos
      },
      { preventScrollReset: true },
    )

  const hoje = hojeIso()
  const pendentes = (operacoes.data ?? []).filter((o) => o.status === 'PENDING')
  const paraHoje = pendentes.filter((o) => o.date <= hoje).sort(porDataEHora)
  const atrasadas = paraHoje.filter((o) => o.date < hoje).length
  const proximosDias = pendentes
    .filter((o) => {
      const dias = diasEntre(hoje, o.date)
      return dias >= 1 && dias <= 7
    })
    .sort(porDataEHora)
  const abrirDetalhe = (op: Operacao) => setOperacaoDetalhada(op)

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
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina titulo="Agendamento" />

      <section
        aria-label="Resumo da agenda"
        className="bg-card border-border rounded-cartao grid grid-cols-3 border sm:grid-cols-[1.6fr_1fr_1fr_1fr]"
      >
        <Indicador
          destaque
          className="col-span-3 max-sm:border-b sm:col-span-1 sm:border-r"
          rotulo="Para hoje"
          valor={carregando ? undefined : paraHoje.length}
          apoio={
            atrasadas > 0
              ? `operações, ${atrasadas} ${plural(atrasadas, 'atrasada', 'atrasadas')}`
              : 'operações'
          }
        />
        <Indicador
          rotulo="Nos próximos 7 dias"
          valor={carregando ? undefined : proximosDias.length}
          apoio="operações"
        />
        <Indicador
          className="border-l"
          rotulo="Atrasadas"
          valor={carregando ? undefined : atrasadas}
          apoio={atrasadas > 0 ? 'precisam remarcar' : 'tudo em dia'}
          alerta={atrasadas > 0}
        />
        <Indicador
          className="border-l"
          rotulo="A fazer"
          valor={carregando ? undefined : pendentes.length}
          apoio="no total"
        />
      </section>

      {erroRemarcacao && (
        <div
          role="alert"
          className="bg-destructive-subtle text-destructive-strong ring-destructive/20 text-corpo rounded-controle flex items-start gap-2.5 px-4 py-3 ring-1"
        >
          <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
          <span>{erroRemarcacao}</span>
        </div>
      )}

      {carregando && <Skeleton className="rounded-cartao h-64 w-full" />}

      {/*
        Agenda e mês como abas de uma superfície: a troca de visão fica num lugar só.
        Sem nenhuma operação o calendário continua na tela, vazio (pedido do Carlos,
        16/11/2026): é nele que se clica no dia para agendar.
      */}
      {!carregando && (
        <Tabs asChild value={visao} onValueChange={trocarVisao}>
          <Superficie>
            {/*
              A ação mora na faixa das abas, dentro da caixa: botão solto no fundo do
              sistema é antipadrão (Carlos, 16/11/2026). Fica fora do tablist para o
              leitor de tela não a contar como aba.
            */}
            <div className="bg-muted/60 border-border flex items-center gap-2 border-b pr-4 sm:pr-6">
              <TabsList
                aria-label="Visão do agendamento"
                className="min-w-0 flex-1 self-stretch border-b-0 bg-transparent"
              >
                <TabsTrigger value="agenda">Agenda</TabsTrigger>
                <TabsTrigger value="mes">Mês</TabsTrigger>
                <TabsTrigger value="visitas">Visitas</TabsTrigger>
              </TabsList>
              {/* O recuo em volta é o alcance do anel de foco: a caixa corta (cantos redondos). */}
              <div className="shrink-0 py-(--ring-reach)">
                <Button className="max-lg:h-11" onClick={() => setDataNovaOperacao(hoje)}>
                  <CalendarPlus aria-hidden />
                  Agendar operação
                </Button>
              </div>
            </div>

            <TabsContent value="agenda">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <Secao titulo="Hoje" contagem={paraHoje.length}>
                  {paraHoje.length > 0 ? (
                    <AgendaOperacoes
                      operacoes={paraHoje}
                      talhaoPorId={talhaoPorId}
                      hoje={hoje}
                      aoAbrir={abrirDetalhe}
                    />
                  ) : (
                    <p className="text-corpo text-muted-foreground">Nada para hoje.</p>
                  )}
                </Secao>
                <Secao titulo="Próximos 7 dias" contagem={proximosDias.length}>
                  {proximosDias.length > 0 ? (
                    <AgendaOperacoes
                      operacoes={proximosDias}
                      talhaoPorId={talhaoPorId}
                      hoje={hoje}
                      aoAbrir={abrirDetalhe}
                      agruparPorDia
                    />
                  ) : (
                    <p className="text-corpo text-muted-foreground">
                      Nada nos próximos 7 dias. O mês mostra o que vem depois.
                    </p>
                  )}
                </Secao>
              </div>
            </TabsContent>

            <TabsContent value="mes">
              <Suspense
                fallback={<Skeleton className="rounded-controle h-[620px] w-full" />}
              >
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
              </Suspense>
              <div className="border-border mt-4 border-t pt-4">
                <LegendaOperacoes />
              </div>
            </TabsContent>

            <TabsContent value="visitas">
              <VisitasDeTodosTalhoes talhaoPorId={talhaoPorId} />
            </TabsContent>
          </Superficie>
        </Tabs>
      )}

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
        aoReabrir={() => {
          if (operacaoDetalhada) situacao.pedir(operacaoDetalhada, 'reabrir')
          setOperacaoDetalhada(null)
        }}
        aoFinalizar={() => {
          if (operacaoDetalhada) situacao.pedir(operacaoDetalhada, 'finalizar')
          setOperacaoDetalhada(null)
        }}
        aoExcluir={() => {
          setOperacaoParaExcluir(operacaoDetalhada)
          setOperacaoDetalhada(null)
        }}
      />
      {situacao.dialogo}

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
          aoSalvar={(op) => {
            setOperacaoEmEdicao(null)
            toast.success('Operação salva', {
              description: APARENCIA_OPERACAO[op.type].rotulo,
            })
          }}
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
            Excluir a operação de{' '}
            <strong>
              {operacaoParaExcluir
                ? APARENCIA_OPERACAO[operacaoParaExcluir.type].rotulo
                : ''}
            </strong>
            {'? Não dá para desfazer.'}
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
        aoSalvar={(op) => {
          setDataNovaOperacao(null)
          toast.success('Operação agendada', {
            description: APARENCIA_OPERACAO[op.type].rotulo,
          })
        }}
      />
    </div>
  )
}
