import { useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarCheck, CalendarPlus, Sprout } from 'lucide-react'
import { toast } from 'sonner'
import { listarCiclosDoTalhao, iniciarCiclo, encerrarCiclo } from '@/api/recursos'
import { ApiError } from '@/api/client'
import { formatarData } from '@/lib/formatadores'
import { Skeleton } from '@/components/ui/skeleton'
import { Secao } from '@/components/Secao'
import { cn } from '@/lib/utils'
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
      const ciclo = await iniciarCiclo(talhaoId)
      await invalidarCiclos()
      setIniciarAberto(false)
      toast.success('Ciclo iniciado', { description: ciclo?.name })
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
      toast.success('Ciclo encerrado', { description: cicloAtivo.name })
    } catch (error) {
      setErro(
        error instanceof ApiError ? error.message : 'Não foi possível encerrar o ciclo.',
      )
    } finally {
      setProcessando(false)
    }
  }

  let conteudo: ReactNode
  if (ciclos.isPending) {
    conteudo = <Skeleton className="rounded-cartao h-20 w-full" />
  } else if (!cicloAtivo && historico.length === 0) {
    conteudo = (
      <p className="bg-card border-border rounded-cartao text-corpo text-muted-foreground border px-4 py-3">
        {culturaAtual
          ? 'Nenhum ciclo ainda. Inicie o da safra atual para registrar visitas.'
          : 'Defina a cultura atual do talhão (em Editar) antes de iniciar um ciclo.'}
      </p>
    )
  } else {
    conteudo = (
      <ul className="bg-card border-border rounded-cartao divide-border divide-y border">
        {[...(cicloAtivo ? [cicloAtivo] : []), ...historico].map((c) => {
          const ativo = c.status === 'ACTIVE'
          return (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <Sprout
                className={cn(
                  'size-5 shrink-0',
                  ativo ? 'text-primary' : 'text-muted-foreground',
                )}
                aria-hidden
              />
              <span className="min-w-0 flex-1">
                <span className="text-corpo block font-medium">{c.name}</span>
                <span className="text-meta text-muted-foreground block tabular-nums">
                  {ativo
                    ? `Desde ${formatarData(c.startDate)}, em andamento`
                    : `${formatarData(c.startDate)} a ${formatarData(c.endDate)}`}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <Secao
      titulo="Ciclos de safra"
      acao={
        cicloAtivo
          ? {
              rotulo: 'Encerrar ciclo',
              icone: CalendarCheck,
              aoClicar: () => setEncerrarAberto(true),
            }
          : {
              rotulo: 'Iniciar ciclo',
              icone: CalendarPlus,
              aoClicar: () => setIniciarAberto(true),
              desabilitada: !culturaAtual,
            }
      }
    >
      {conteudo}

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
    </Secao>
  )
}
