import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarCheck, CalendarPlus, Sprout } from 'lucide-react'
import { toast } from 'sonner'
import { listarCiclosDoTalhao, iniciarCiclo, encerrarCiclo } from '@/api/recursos'
import { ApiError } from '@/api/client'
import { formatarData } from '@/lib/formatadores'
import type { ColumnDef } from '@tanstack/react-table'
import type { Ciclo } from '@/api/tipos'
import { TabelaDados } from '@/components/TabelaDados'
import { BotaoDaSecao, Secao, type AcaoDaSecao } from '@/components/Secao'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EstadoErro } from '@/components/EstadoErro'
import { AcoesLinha } from '@/components/AcoesLinha'
import { ColheitaFormDialog } from './ColheitaFormDialog'
import { ResultadoDaSafra } from './ResultadoDaSafra'
import { ComparativoDeSafras } from './ComparativoDeSafras'
import { safraEncerrada } from './safras'
import { invalidarResultadosDaSafra } from '@/features/operacoes/invalidarOperacoes'

interface PainelCicloProps {
  readonly talhaoId: number
  /** Backend recusa iniciar ciclo (422) sem cultura definida no talhão. */
  readonly culturaAtual: string | null
  /** Na aba própria: o título fica com a aba e iniciar vira a ação principal (verde); encerrar fica contornado, por fechar a safra. */
  readonly emAba?: boolean
  /** Sem cultura não há safra: o painel oferece abrir a edição do talhão, em vez de mandar procurar. */
  readonly aoDefinirCultura?: () => void
  /** A safra escolhida no seletor da ficha: o resultado embaixo da lista é dela. */
  readonly safraSelecionada?: Ciclo | null
}

/**
 * Ciclo de safra do talhão: iniciar/encerrar + histórico. Sem CRUD de
 * formulário — o backend não expõe edição de ciclo, só criar (nome e data
 * gerados automaticamente a partir da cultura) e finalizar (data de hoje).
 */
export function PainelCiclo({
  talhaoId,
  culturaAtual,
  emAba = false,
  aoDefinirCultura,
  safraSelecionada = null,
}: PainelCicloProps) {
  const queryClient = useQueryClient()
  const ciclos = useQuery({
    queryKey: ['ciclos', talhaoId],
    queryFn: () => listarCiclosDoTalhao(talhaoId),
  })

  const [iniciarAberto, setIniciarAberto] = useState(false)
  const [encerrarAberto, setEncerrarAberto] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  // O alvo fica guardado pelo id, e a janela aberta à parte: ao fechar, o conteúdo não some durante a saída.
  const [colheitaId, setColheitaId] = useState<number | null>(null)
  const [colheitaAberta, setColheitaAberta] = useState(false)
  const colheitaAlvo = ciclos.data?.find((c) => c.id === colheitaId) ?? null
  function abrirColheita(c: Ciclo) {
    setColheitaId(c.id)
    setColheitaAberta(true)
  }

  // Safra encerrada escolhida: nada que altere ela. A colheita se lança antes de encerrar.
  const lendoEncerrada = safraEncerrada(safraSelecionada)
  const cicloAtivo = ciclos.data?.find((c) => c.status === 'ACTIVE') ?? null
  const historico = (ciclos.data ?? []).filter((c) => c.status !== 'ACTIVE')

  async function invalidarCiclos() {
    // Encerrar muda o estado da safra e o que o resultado e o comparativo mostram.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['ciclos', talhaoId] }),
      invalidarResultadosDaSafra(queryClient),
    ])
  }

  async function confirmarIniciar() {
    setProcessando(true)
    setErro(null)
    try {
      const ciclo = await iniciarCiclo(talhaoId)
      await invalidarCiclos()
      setIniciarAberto(false)
      toast.success('Safra iniciada', { description: ciclo?.name })
    } catch (error) {
      setErro(
        error instanceof ApiError ? error.message : 'Não foi possível iniciar a safra.',
      )
    } finally {
      setProcessando(false)
    }
  }

  async function confirmarEncerrar() {
    if (!cicloAtivo) return
    setProcessando(true)
    setErro(null)
    try {
      await encerrarCiclo(cicloAtivo.id)
      await invalidarCiclos()
      setEncerrarAberto(false)
      toast.success('Safra encerrada', { description: cicloAtivo.name })
    } catch (error) {
      setErro(
        error instanceof ApiError ? error.message : 'Não foi possível encerrar a safra.',
      )
    } finally {
      setProcessando(false)
    }
  }

  const colunas = useMemo<ColumnDef<Ciclo, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Safra',
        cell: ({ row }) => (
          <span className="inline-flex min-w-0 items-center gap-2 font-medium">
            <Sprout
              className={
                row.original.status === 'ACTIVE'
                  ? 'text-primary size-5 shrink-0'
                  : 'text-muted-foreground size-5 shrink-0'
              }
              aria-hidden
            />
            <span className="truncate">{row.original.name}</span>
            {row.original.id === safraSelecionada?.id && (
              <Badge variant="neutro">Em exibição</Badge>
            )}
          </span>
        ),
      },
      {
        id: 'inicio',
        header: 'Início',
        accessorFn: (c) => formatarData(c.startDate),
        cell: ({ row }) => (
          <span className="tabular-nums">{formatarData(row.original.startDate)}</span>
        ),
      },
      {
        id: 'fim',
        header: 'Fim',
        accessorFn: (c) => (c.status === 'ACTIVE' ? '' : formatarData(c.endDate)),
        meta: { celular: 'oculta' },
        cell: ({ row }) =>
          row.original.status === 'ACTIVE' ? (
            <span className="text-muted-foreground">Em andamento</span>
          ) : (
            <span className="tabular-nums">{formatarData(row.original.endDate)}</span>
          ),
      },
      {
        id: 'situacao',
        header: 'Status',
        accessorFn: (c) => (c.status === 'ACTIVE' ? 'Em andamento' : 'Encerrada'),
        cell: ({ row }) =>
          row.original.status === 'ACTIVE' ? (
            <Badge variant="success">Em andamento</Badge>
          ) : (
            <Badge variant="neutro">Encerrada</Badge>
          ),
      },
    ],
    [safraSelecionada?.id],
  )

  const acao: AcaoDaSecao = cicloAtivo
    ? {
        rotulo: 'Encerrar safra',
        icone: CalendarCheck,
        aoClicar: () => setEncerrarAberto(true),
      }
    : {
        rotulo: 'Iniciar safra',
        icone: CalendarPlus,
        aoClicar: () => setIniciarAberto(true),
        desabilitada: !culturaAtual,
        principal: emAba,
      }
  // Encerrar só some com safra encerrada escolhida; iniciar outra não altera a antiga.
  const acaoVisivel = cicloAtivo && lendoEncerrada ? undefined : acao
  const todas = [...(cicloAtivo ? [cicloAtivo] : []), ...historico]

  // Na aba, o botão vai para a linha da busca: uma faixa de controles só.
  return (
    <Secao titulo="Safras" tituloOculto={emAba} acao={emAba ? undefined : acaoVisivel}>
      {ciclos.isError ? (
        <EstadoErro
          titulo="Não deu para carregar as safras"
          erro={ciclos.error}
          aoTentarDeNovo={() => void ciclos.refetch()}
        />
      ) : (
        <TabelaDados
          dados={todas}
          colunas={colunas}
          carregando={ciclos.isPending}
          placeholderBusca="Buscar pelo nome da safra"
          ferramentas={emAba && acaoVisivel && <BotaoDaSecao acao={acaoVisivel} />}
          acoes={(c) => (
            <AcoesLinha
              descricao={c.name}
              acaoExtra={
                c.status === 'ACTIVE'
                  ? {
                      rotulo:
                        c.harvestedBags == null ? 'Lançar colheita' : 'Corrigir colheita',
                      aoSelecionar: () => abrirColheita(c),
                    }
                  : undefined
              }
            />
          )}
          vazio={{
            titulo: 'Nenhuma safra registrada',
            descricao: culturaAtual
              ? 'Inicie a safra atual para registrar visitas.'
              : 'Defina a cultura do talhão antes de iniciar a safra.',
            acao:
              !culturaAtual && aoDefinirCultura ? (
                <Button variant="secondary" onClick={aoDefinirCultura}>
                  Definir cultura
                </Button>
              ) : undefined,
          }}
        />
      )}

      {safraSelecionada && !ciclos.isError && (
        <div className="border-border space-y-8 border-t pt-6">
          <ResultadoDaSafra
            safra={safraSelecionada}
            somenteLeitura={safraSelecionada.status !== 'ACTIVE'}
            aoEditarTalhao={aoDefinirCultura}
            aoLancarColheita={
              safraSelecionada.status === 'ACTIVE'
                ? () => abrirColheita(safraSelecionada)
                : undefined
            }
          />
          <ComparativoDeSafras
            talhaoId={talhaoId}
            totalDeSafras={ciclos.data?.length ?? 0}
          />
        </div>
      )}

      <ColheitaFormDialog
        aberto={colheitaAberta}
        aoMudarAberto={setColheitaAberta}
        safra={colheitaAlvo}
        talhaoId={talhaoId}
        aoSalvar={(c) => toast.success('Colheita salva', { description: c.name })}
      />

      <ConfirmacaoExclusao
        aberto={iniciarAberto}
        aoMudarAberto={setIniciarAberto}
        titulo="Iniciar safra"
        descricao={
          <>
            Iniciar uma nova safra de <strong>{culturaAtual}</strong> para este talhão? O
            nome e a data de início são gerados automaticamente.
          </>
        }
        aoConfirmar={confirmarIniciar}
        excluindo={processando}
        erro={erro}
        rotuloConfirmar="Iniciar safra"
        varianteConfirmar="primary"
      />

      <ConfirmacaoExclusao
        aberto={encerrarAberto}
        aoMudarAberto={setEncerrarAberto}
        titulo="Encerrar safra"
        descricao={
          <>
            Encerrar <strong>{cicloAtivo?.name}</strong>? A data de colheita será
            preenchida com a data de hoje e ela vai para o histórico.
            {cicloAtivo && cicloAtivo.harvestedBags == null && (
              <span className="mt-3 block space-y-2">
                <span className="block">
                  A colheita ainda não foi lançada. Depois de encerrar, a safra fica só
                  para leitura.
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  className="max-lg:h-11"
                  onClick={() => {
                    setEncerrarAberto(false)
                    abrirColheita(cicloAtivo)
                  }}
                >
                  Lançar colheita antes
                </Button>
              </span>
            )}
          </>
        }
        aoConfirmar={confirmarEncerrar}
        excluindo={processando}
        erro={erro}
        rotuloConfirmar="Encerrar safra"
        varianteConfirmar="primary"
      />
    </Secao>
  )
}
