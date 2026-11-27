/**
 * A frase do que falta para calcular, num lugar só: o resultado grande e a barra do
 * celular dizem a mesma coisa com as mesmas palavras. "Faltam 3 de 7 teores"; sem um
 * total coerente (menor que o que falta), fica "Faltam 3 dados".
 */
export function textoDoQueFalta(faltam: number, total: number, substantivo: string): string {
  const comeco = faltam === 1 ? 'Falta' : 'Faltam'
  return total >= faltam
    ? `${comeco} ${faltam} de ${total} ${substantivo}`
    : `${comeco} ${faltam} ${substantivo}`
}
