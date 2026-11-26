/** "Calculadora do Talhão 12": não repete "talhão" quando a identificação já começa com a palavra. */
export function tituloDaCalculadora(identificacao: string | undefined): string {
  if (!identificacao) return 'Calculadora do talhão'
  const jaDizTalhao = /^talh[ãa]o(\s|$)/i.test(identificacao.trim())
  return jaDizTalhao ? `Calculadora do ${identificacao}` : `Calculadora do talhão ${identificacao}`
}
