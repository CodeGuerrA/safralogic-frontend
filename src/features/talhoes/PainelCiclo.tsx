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
import { useMoldura } from '@/components/ui/superficie'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { Button } from '@/components/ui/button'
import { EstadoErro } from '@/components/EstadoErro'

interface PainelCicloProps {
  readonly talhaoId: number
  /** Backend recusa iniciar ciclo (422) sem cultura definida no talhão. */
  readonly culturaAtual: string | null
  /** Na aba própria: o título fica com a aba e iniciar vira a ação principal (verde); encerrar fica contornado, por fechar a safra. */
  readonly emAba?: boolean
  /** Sem cultura não há safra: o painel oferece abrir a edição do talhão, em vez de mandar procurar. */
  readonly aoDefinirCultura?: () => void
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
}: PainelCicloProps) {
  const queryClient = useQueryClient()
  const moldura = useMoldura()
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

  let conteudo: ReactNode
  if (ciclos.isError) {
    conteudo = (
      <EstadoErro
        titulo="Não deu para carregar as safras"
        erro={ciclos.error}
        aoTentarDeNovo={() => void ciclos.refetch()}
      />
    )
  } else if (ciclos.isPending) {
    conteudo = <Skeleton className="rounded-cartao h-20 w-full" />
  } else if (!cicloAtivo && historico.length === 0) {
    conteudo = (
      <div
        className={cn(
          moldura,
          'flex flex-wrap items-center justify-between gap-3 px-4 py-3',
        )}
      >
        <p className="text-corpo text-muted-foreground">
          {culturaAtual
            ? 'Nenhuma safra ainda. Inicie a safra atual para registrar visitas.'
            : 'Defina a cultura do talhão antes de iniciar a safra.'}
        </p>
        {!culturaAtual && aoDefinirCultura && (
          <Button variant="secondary" onClick={aoDefinirCultura}>
            Definir cultura
          </Button>
        )}
      </div>
    )
  } else {
    conteudo = (
      <ul className={cn(moldura, 'divide-border divide-y')}>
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
      titulo="Safras"
      tituloOculto={emAba}
      acao={
        cicloAtivo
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
      }
    >
      {conteudo}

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
