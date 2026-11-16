/**
 * Data local em ISO (AAAA-MM-DD). `toISOString()` usa UTC: no Brasil, depois das 21h
 * ela já devolve o dia seguinte, e a operação de hoje aparecia como de amanhã.
 */
export function hojeIso(agora = new Date()): string {
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

/** Dias de `de` até `ate` (datas ISO), sem fuso no meio. Negativo se `ate` vem antes. */
export function diasEntre(de: string, ate: string): number {
  const [a, b] = [de, ate].map((iso) => {
    const [ano, mes, dia] = iso.split('-').map(Number)
    return Date.UTC(ano!, mes! - 1, dia!)
  })
  return Math.round((b! - a!) / 86_400_000)
}

/** "Quinta-feira, 9 de outubro de 2026", para o cabeçalho do agendamento. */
export function dataPorExtenso(iso: string): string {
  const [ano, mes, dia] = iso.split('-').map(Number)
  const texto = new Date(ano!, mes! - 1, dia!).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Primeiro e último dia do mês da data ISO, para o filtro que abre no mês corrente. */
export function intervaloDoMes(iso: string): { de: string; ate: string } {
  const [ano, mes] = iso.split('-').map(Number)
  const ultimo = new Date(ano!, mes!, 0).getDate()
  const mm = String(mes).padStart(2, '0')
  return { de: `${ano}-${mm}-01`, ate: `${ano}-${mm}-${String(ultimo).padStart(2, '0')}` }
}
