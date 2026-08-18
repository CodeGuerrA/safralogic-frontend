/**
 * Quebra o texto acumulado em blocos por linha em branco de nível superior,
 * ciente de cerca de código (```): uma linha em branco DENTRO de uma cerca
 * não é fronteira de bloco, senão a resposta quebra ao meio na renderização.
 *
 * Cada bloco fechado (todos menos o último) tem conteúdo estável entre um
 * token e o próximo — é isso que permite memoizar a renderização de cada um
 * e reparsear markdown só do bloco aberto, evitando o O(n²) do legado
 * (`innerHTML = renderMd(acumulado)` a cada token).
 */
export function dividirEmBlocos(texto: string): string[] {
  if (texto === '') return []

  const linhas = texto.split('\n')
  const blocos: string[] = []
  let atual: string[] = []
  let dentroCerca = false

  for (const linha of linhas) {
    if (/^\s*```/.test(linha)) dentroCerca = !dentroCerca

    if (!dentroCerca && linha.trim() === '') {
      if (atual.length > 0) {
        blocos.push(atual.join('\n'))
        atual = []
      }
      continue
    }
    atual.push(linha)
  }
  if (atual.length > 0) blocos.push(atual.join('\n'))

  return blocos
}
