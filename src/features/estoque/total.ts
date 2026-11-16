/** "Mostrando 1–20 de 143 insumos": o total escrito de toda lista paginada no servidor. */
export function textoDoTotal(
  pagina: number,
  naPagina: number,
  total: number,
  tamanhoDaPagina: number,
  substantivo: { singular: string; plural: string },
): string {
  if (total === 0) return ''
  const primeiro = pagina * tamanhoDaPagina + 1
  const ultimo = pagina * tamanhoDaPagina + naPagina
  const nome = total === 1 ? substantivo.singular : substantivo.plural
  return `Mostrando ${primeiro}–${ultimo} de ${total} ${nome}`
}
