const FORMATO_DO_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/**
 * Dia de hoje em ISO (AAAA-MM-DD) no fuso de Brasília, não no da máquina: "hoje" é decisão do negócio
 * (nota time-and-timezones, itens 3 e 5). `toISOString()` usa UTC e erra depois das 21h; o fuso da
 * máquina erra para quem a opera de outro lugar.
 */
export function hojeIso(agora = new Date()): string {
  const partes = Object.fromEntries(
    FORMATO_DO_DIA.formatToParts(agora).map((p) => [p.type, p.value]),
  )
  return `${partes.year}-${partes.month}-${partes.day}`
}
