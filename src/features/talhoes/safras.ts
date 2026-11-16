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
