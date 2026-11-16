import type { Ciclo, Operacao } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'

/**
 * Safra que a ficha do talhão mostra: a do endereço (?safra=id), se existir neste
 * talhão; senão a em andamento; senão a mais recente. Sem safra nenhuma, null.
 */
export function escolherSafra(
  ciclos: readonly Ciclo[] | undefined,
  idDoEndereco: string | null,
): Ciclo | null {
  if (!ciclos || ciclos.length === 0) return null
  const pedida = idDoEndereco
    ? ciclos.find((c) => String(c.id) === idDoEndereco)
    : undefined
  if (pedida) return pedida
  const ativa = ciclos.find((c) => c.status === 'ACTIVE')
  if (ativa) return ativa
  return (
    [...ciclos].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? ''))[0] ??
    null
  )
}

export function safraEncerrada(safra: Ciclo | null): safra is Ciclo {
  return safra?.status === 'COMPLETED'
}

/** "Safra encerrada em 10/03/2026: só leitura" (sem data, não inventa uma). */
export function avisoDeSomenteLeitura(safra: Ciclo): string {
  return safra.endDate
    ? `Safra encerrada em ${formatarData(safra.endDate)}: só leitura`
    : 'Safra encerrada: só leitura'
}

/**
 * As operações do talhão que pertencem à safra escolhida. O servidor devolve todas as
 * do usuário (inclusive de safras encerradas), então o filtro é daqui. O `cycleId` da
 * operação chega como texto; o da safra é número. Sem safra escolhida (talhão que
 * ainda não teve nenhuma), valem todas as do talhão.
 */
export function operacoesDaSafra(
  operacoes: readonly Operacao[] | undefined,
  talhaoId: number,
  safra: Ciclo | null,
): Operacao[] {
  return (operacoes ?? []).filter(
    (o) => o.fieldId === talhaoId && (safra === null || o.cycleId === String(safra.id)),
  )
}

/**
 * Registros antigos, de antes de as safras existirem (`cycleId` vazio). O servidor de
 * hoje sempre grava a safra em operação e visita nova (a em andamento, ou a informada);
 * só operação antiga pode estar sem ela. Ficam num grupo à parte, com o nome escrito,
 * e nunca dentro de uma safra que não é a deles.
 */
export function operacoesSemSafra(
  operacoes: readonly Operacao[] | undefined,
  talhaoId: number,
): Operacao[] {
  return (operacoes ?? []).filter((o) => o.fieldId === talhaoId && o.cycleId === null)
}

/** Hoje como AAAA-MM-DD, no relógio de quem usa (a data do laudo também é de calendário). */
function hojeIso(): string {
  const d = new Date()
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
}

/** Fim da janela da safra: a data de encerramento, ou hoje enquanto está em andamento. */
export function fimDaSafra(safra: Ciclo, hoje: string = hojeIso()): string {
  return safra.endDate ?? hoje
}

/**
 * Os laudos do período da safra: data do envio entre o início e o fim (ou hoje, se em
 * andamento). Sem safra, valem todos. A API não amarra laudo a safra, por isso o corte é por data.
 */
export function laudosDaSafra<T extends { readonly createdAt: string }>(
  laudos: readonly T[] | undefined,
  safra: Ciclo | null,
  hoje: string = hojeIso(),
): T[] {
  if (!laudos) return []
  if (!safra) return [...laudos]
  const fim = fimDaSafra(safra, hoje)
  return laudos.filter((l) => {
    const dia = l.createdAt.slice(0, 10)
    return dia >= safra.startDate && dia <= fim
  })
}

/** A safra que veio antes da escolhida: a de início mais próximo, anterior ao dela. */
export function safraAnterior(
  ciclos: readonly Ciclo[] | undefined,
  safra: Ciclo | null,
): Ciclo | null {
  if (!ciclos || !safra) return null
  return (
    ciclos
      .filter((c) => c.id !== safra.id && c.startDate < safra.startDate)
      .sort((a, b) => b.startDate.localeCompare(a.startDate))[0] ?? null
  )
}

const JANELA_MAXIMA_DO_SATELITE_EM_DIAS = 366

function somarDias(dia: string, dias: number): string {
  const d = new Date(`${dia}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

/**
 * Período que o satélite lê para a safra: do início ao fim (ou hoje). O servidor recusa
 * janela maior que 366 dias, então a que passa disso começa 366 dias antes do fim.
 */
export function periodoDaSafra(
  safra: Ciclo,
  hoje: string = hojeIso(),
): { from: string; to: string } {
  const to = fimDaSafra(safra, hoje)
  const limite = somarDias(to, -JANELA_MAXIMA_DO_SATELITE_EM_DIAS)
  return { from: safra.startDate < limite ? limite : safra.startDate, to }
}
