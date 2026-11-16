interface CabecalhoPaginaProps {
  readonly titulo: string
}

/**
 * Título da página, sozinho sobre o fundo. Sem linha embaixo (contagem, data) e sem
 * botão: os dois são antipadrão (Carlos, 16/11/2026). A ação da tela mora dentro da
 * caixa do conteúdo, na linha da busca ou na faixa das abas.
 */
export function CabecalhoPagina({ titulo }: CabecalhoPaginaProps) {
  return <h1 className="text-titulo font-semibold text-balance">{titulo}</h1>
}
