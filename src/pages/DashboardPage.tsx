import { lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarPlus, TriangleAlert } from 'lucide-react'
import { useCadastros } from '@/data/cadastros'
import { LegendaOperacoes } from '@/features/operacoes/LegendaOperacoes'
import { ResumoDaAgenda } from '@/features/operacoes/ResumoDaAgenda'
import { useAgendaDoDia } from '@/features/operacoes/useAgendaDoDia'
import { useDialogosDaAgenda } from '@/features/operacoes/useDialogosDaAgenda'
import { useRemarcacaoDeOperacao } from '@/features/operacoes/useRemarcacaoDeOperacao'
import { AgendaOperacoes } from '@/features/operacoes/AgendaOperacoes'
import { VisitasDeTodosTalhoes } from '@/features/visitas/VisitasDeTodosTalhoes'
import { useCelular } from '@/hooks/useCelular'
import { EstadoErro } from '@/components/EstadoErro'
import { Secao } from '@/components/Secao'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Superficie } from '@/components/ui/superficie'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'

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

type Visao = 'agenda' | 'mes' | 'visitas'

/** Sem escolha na URL, o mês abre no tablet e no computador e a agenda no celular. */
function visaoAberta(visao: string | null, celular: boolean): Visao {
  if (visao === 'mes' || visao === 'agenda' || visao === 'visitas') return visao
  return celular ? 'agenda' : 'mes'
}

export function DashboardPage() {
  const { produtores, fazendas, talhoes, operacoes } = useCadastros()

  const carregando =
    produtores.isPending || fazendas.isPending || talhoes.isPending || operacoes.isPending
  const erro = produtores.error ?? fazendas.error ?? talhoes.error ?? operacoes.error

  const { hoje, talhaoPorId, pendentes, paraHoje, atrasadas, proximosDias } =
    useAgendaDoDia(operacoes.data, talhoes.data)
  const { erroRemarcacao, remarcarOperacao } = useRemarcacaoDeOperacao(
    operacoes.data,
    talhaoPorId,
  )
  const { abrirDetalhe, agendarEm, dialogos } = useDialogosDaAgenda({
    talhoes: talhoes.data,
    fazendas: fazendas.data,
    produtores: produtores.data,
    talhaoPorId,
  })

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

      <ResumoDaAgenda
        carregando={carregando}
        paraHoje={paraHoje.length}
        proximosDias={proximosDias.length}
        atrasadas={atrasadas}
        pendentes={pendentes.length}
      />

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
            <div className="bg-muted/60 border-border flex flex-col border-b sm:flex-row sm:items-center sm:gap-2 sm:pr-6">
              <TabsList
                aria-label="Visão do agendamento"
                className="min-w-0 self-stretch border-b-0 bg-transparent sm:flex-1"
              >
                <TabsTrigger value="agenda">Agenda</TabsTrigger>
                <TabsTrigger value="mes">Mês</TabsTrigger>
                <TabsTrigger value="visitas">Visitas</TabsTrigger>
              </TabsList>
              {/* O recuo em volta é o alcance do anel de foco: a caixa corta (cantos redondos). */}
              {/* Abaixo de 640 px o botão desce para a linha de baixo, na largura da caixa: ao lado das abas ele as cobria. */}
              <div className="px-4 pb-4 sm:shrink-0 sm:p-0 sm:py-(--ring-reach)">
                <Button
                  className="max-lg:h-11 max-sm:w-full"
                  onClick={() => agendarEm(hoje)}
                >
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
                  aoClicarData={agendarEm}
                  aoClicarOperacao={(id) =>
                    abrirDetalhe((operacoes.data ?? []).find((o) => o.id === id) ?? null)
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

      {dialogos}
    </div>
  )
}
