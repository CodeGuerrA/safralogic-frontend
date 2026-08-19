import { motion } from 'motion/react'
import { CalendarCheck2 } from 'lucide-react'
import type { Operacao, Talhao } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { APARENCIA_OPERACAO } from './aparencia'

interface ProximasOperacoesProps {
  readonly operacoes: Operacao[] | undefined
  readonly talhaoPorId: Map<number, Talhao>
  readonly carregando: boolean
  readonly limite?: number
}

const DIA_EM_MS = 86_400_000

/** Rótulo relativo: "hoje" comunica urgência melhor que "14/08". */
function rotuloDeData(iso: string) {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const data = new Date(`${iso}T00:00:00`)
  const dias = Math.round((data.getTime() - hoje.getTime()) / DIA_EM_MS)

  if (dias === 0) return { texto: 'Hoje', urgente: true }
  if (dias === 1) return { texto: 'Amanhã', urgente: true }
  if (dias < 0) return { texto: `Atrasada há ${Math.abs(dias)}d`, urgente: true }
  if (dias <= 7) return { texto: `Em ${dias} dias`, urgente: false }

  return {
    texto: data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
    urgente: false,
  }
}

/**
 * Lista cronológica do que vem a seguir.
 *
 * O calendário mostra o mês; esta lista responde "o que eu preciso fazer",
 * que é a pergunta real de quem abre o sistema de manhã. Ideia adaptada do
 * padrão de calendário-caixa-de-entrada do catálogo 21st.dev.
 */
export function ProximasOperacoes({
  operacoes,
  talhaoPorId,
  carregando,
  limite = 6,
}: ProximasOperacoesProps) {
  if (carregando) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-lg" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  const pendentes = (operacoes ?? [])
    .filter((o) => o.status === 'PENDING')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limite)

  if (pendentes.length === 0) {
    return (
      <div className="py-8 text-center">
        <CalendarCheck2
          className="text-muted-foreground mx-auto size-8 opacity-40"
          aria-hidden
        />
        <p className="text-muted-foreground mt-3 text-sm">
          Nenhuma operação pendente. Tudo em dia.
        </p>
      </div>
    )
  }

  return (
    <ul className="divide-border divide-y">
      {pendentes.map((op, i) => {
        const { rotulo, classeFundo, icone: Icone } = APARENCIA_OPERACAO[op.type]
        const talhao = talhaoPorId.get(op.fieldId)
        const data = rotuloDeData(op.date)

        return (
          <motion.li
            key={op.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
          >
            <span
              className={`${classeFundo} grid size-9 shrink-0 place-items-center rounded-lg text-white`}
              aria-hidden
            >
              <Icone className="size-4" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{rotulo}</p>
              <p className="text-muted-foreground truncate text-xs">
                {talhao?.name ?? 'Talhão não encontrado'}
                {op.hora && ` · ${op.hora}`}
              </p>
            </div>

            {data.urgente ? (
              <Badge variant="warning" className="shrink-0">
                {data.texto}
              </Badge>
            ) : (
              <span className="text-muted-foreground shrink-0 text-xs">{data.texto}</span>
            )}
          </motion.li>
        )
      })}
    </ul>
  )
}
