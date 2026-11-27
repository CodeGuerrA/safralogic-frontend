import type { EstadoFerramenta, FerramentaUsada } from './tipos'

/*
 * Quanto mais "alto" o estado, mais ele importa na hora de resumir várias
 * chamadas num cartão só: algo ainda rodando mantém o cartão girando, e uma
 * falha no meio de vários sucessos precisa aparecer — escondê-la daria a
 * impressão de que a consulta foi inteira.
 */
const PRIORIDADE: Record<EstadoFerramenta, number> = {
  executando: 2,
  erro: 1,
  concluida: 0,
}

/*
 * Estado que o backend passe a emitir e o front ainda não conheça cai aqui.
 * Devolve a prioridade mais baixa de propósito: o cartão já registrado é
 * mantido, em vez de ser substituído por um estado que a interface não sabe
 * desenhar. É borda de I/O — degradar é melhor que quebrar o chat.
 */
function prioridade(estado: EstadoFerramenta): number {
  return PRIORIDADE[estado] ?? 0
}

/**
 * Resume as ferramentas de uma resposta em um cartão por ferramenta.
 *
 * Um único especialista costuma disparar várias chamadas internas para
 * responder uma pergunta (o de manejo faz uma busca por sub-tema na base da
 * Embrapa), e cada uma emitia seu próprio cartão — a conversa virava uma
 * pilha de cartões idênticos, empurrando a resposta para fora da tela.
 * Aqui interessa quais fontes foram consultadas, não quantas vezes cada uma.
 */
export function agruparFerramentas(ferramentas: FerramentaUsada[]): FerramentaUsada[] {
  const porNome = new Map<string, FerramentaUsada>()

  for (const ferramenta of ferramentas) {
    const atual = porNome.get(ferramenta.nome)
    if (!atual) {
      porNome.set(ferramenta.nome, ferramenta)
      continue
    }
    if (prioridade(ferramenta.estado) > prioridade(atual.estado)) {
      // Substitui só o estado: a posição no Map já guarda a ordem de entrada.
      porNome.set(ferramenta.nome, {
        ...atual,
        estado: ferramenta.estado,
        rotulo: ferramenta.rotulo ?? atual.rotulo,
        carregando: ferramenta.carregando ?? atual.carregando,
        icone: ferramenta.icone ?? atual.icone,
      })
    }
  }

  return [...porNome.values()]
}
