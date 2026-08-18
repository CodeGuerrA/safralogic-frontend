import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, History, Leaf } from 'lucide-react'
import { listarCiclosDoTalhao, iniciarCiclo, encerrarCiclo } from '@/api/recursos'
import { ApiError } from '@/api/client'
import { formatarData } from '@/lib/formatadores'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Timeline, TimelineItem, TimelineDot, TimelineTitle, TimelineMeta } from '@/components/ui/timeline'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'

interface PainelCicloProps {
  readonly talhaoId: number
  /** Backend recusa iniciar ciclo (422) sem cultura definida no talhão. */
  readonly culturaAtual: string | null
}

/**
 * Ciclo de safra do talhão: iniciar/encerrar + histórico. Sem CRUD de
 * formulário — o backend não expõe edição de ciclo, só criar (nome e data
 * gerados automaticamente a partir da cultura) e finalizar (data de hoje).
 */
export function PainelCiclo({ talhaoId, culturaAtual }: PainelCicloProps) {
  const queryClient = useQueryClient()
  const ciclos = useQuery({
    queryKey: ['ciclos', talhaoId],
    queryFn: () => listarCiclosDoTalhao(talhaoId),
  })

  const [iniciarAberto, setIniciarAberto] = useState(false)
  const [encerrarAberto, setEncerrarAberto] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const cicloAtivo = ciclos.data?.find((c) => c.status === 'ACTIVE') ?? null
  const historico = (ciclos.data ?? []).filter((c) => c.status !== 'ACTIVE')

  async function invalidarCiclos() {
    await queryClient.invalidateQueries({ queryKey: ['ciclos', talhaoId] })
  }

  async function confirmarIniciar() {
    setProcessando(true)
    setErro(null)
    try {
      await iniciarCiclo(talhaoId)
      await invalidarCiclos()
      setIniciarAberto(false)
    } catch (error) {
      setErro(
        error instanceof ApiError ? error.message : 'Não foi possível iniciar o ciclo.',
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
    } catch (error) {
      setErro(
        error instanceof ApiError ? error.message : 'Não foi possível encerrar o ciclo.',
      )
    } finally {
      setProcessando(false)
    }
  }

  return (
    <Card>
      <CardTitle className="mb-3">Ciclo</CardTitle>

      {ciclos.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      ) : cicloAtivo ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="bg-success-subtle text-success-strong grid size-10 shrink-0 place-items-center rounded-full">
              <Leaf className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-medium">{cicloAtivo.name}</p>
              <p className="text-muted-foreground text-sm">
                Iniciado em {formatarData(cicloAtivo.startDate)} · {cicloAtivo.culture}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setEncerrarAberto(true)}>
            Encerrar ciclo
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            Nenhum ciclo ativo neste talhão.
          </p>
          <div className="text-right">
            <Button
              size="sm"
              disabled={!culturaAtual}
              onClick={() => setIniciarAberto(true)}
            >
              <CalendarPlus aria-hidden />
              Iniciar ciclo
            </Button>
            {!culturaAtual && (
              <p className="text-muted-foreground mt-1.5 text-xs">
                Defina uma cultura atual no talhão antes de iniciar um ciclo.
              </p>
            )}
          </div>
        </div>
      )}

      {historico.length > 0 && (
        <div className="border-border mt-5 border-t pt-4">
          <p className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs font-medium">
            <History className="size-3.5" aria-hidden />
            Histórico de safras
          </p>
          <Timeline>
            {historico.map((c) => (
              <TimelineItem key={c.id}>
                <TimelineDot />
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                  <TimelineTitle>{c.name}</TimelineTitle>
                  <TimelineMeta>
                    {formatarData(c.startDate)} – {formatarData(c.endDate)}
                  </TimelineMeta>
                </div>
              </TimelineItem>
            ))}
          </Timeline>
        </div>
      )}

      <ConfirmacaoExclusao
        aberto={iniciarAberto}
        aoMudarAberto={setIniciarAberto}
        titulo="Iniciar ciclo"
        descricao={
          <>
            Iniciar um novo ciclo de <strong>{culturaAtual}</strong> para este talhão? O
            nome e a data de início são gerados automaticamente.
          </>
        }
        aoConfirmar={confirmarIniciar}
        excluindo={processando}
        erro={erro}
        rotuloConfirmar="Iniciar ciclo"
        varianteConfirmar="primary"
      />

      <ConfirmacaoExclusao
        aberto={encerrarAberto}
        aoMudarAberto={setEncerrarAberto}
        titulo="Encerrar ciclo"
        descricao={
          <>
            Encerrar <strong>{cicloAtivo?.name}</strong>? A data de colheita será
            preenchida com a data de hoje e ele vai para o histórico.
          </>
        }
        aoConfirmar={confirmarEncerrar}
        excluindo={processando}
        erro={erro}
        rotuloConfirmar="Encerrar ciclo"
        varianteConfirmar="primary"
      />
    </Card>
  )
}
