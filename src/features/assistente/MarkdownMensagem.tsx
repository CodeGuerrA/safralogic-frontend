import { Children, isValidElement, memo, useMemo, type ReactNode } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ExternalLink, Info } from 'lucide-react'
import { dividirEmBlocos } from './blocos'
import { BlocoCodigo } from './BlocoCodigo'
import { ChipDeFonte, ItemDeFonte, ListaDeFontes } from './ChipsDeFontes'
import { EscritaContexto } from './escritaContexto'
import { fecharBlocoAberto } from './fecharMarkdown'
import { blocosDeFontes, dominioDe, listaSoDeLinks } from './fontes'
import { CabecalhoDaTabela, CelulaDaTabela, TabelaMarkdown } from './TabelaMarkdown'
import { textoDoNo } from './textoDoNo'

/**
 * Sem rehype-raw de propósito: react-markdown nunca usa innerHTML e escapa
 * HTML cru por padrão. É isso que fecha os 3 pontos de XSS do legado
 * (`marked.parse()` → `innerHTML`, o pior deles lendo de volta o
 * localStorage). Não adicionar rehype-raw — reabriria o mesmo buraco.
 */
const COMPONENTES: Components = {
  a: ({ children, href, ...props }) => {
    // Só o endereço http(s) ganha o ícone; o `react-markdown` já descarta `javascript:` e afins.
    const externo = dominioDe(href) !== null
    return (
      <a
        {...props}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        {children}
        {externo && (
          <>
            <ExternalLink className="ml-1 inline size-3.5 align-[-0.125em]" aria-hidden />
            {' '}
<span className="sr-only">(abre em nova aba)</span>
          </>
        )}
      </a>
    )
  },
  p: ({ children, ...props }) => (
    <p {...props} className="my-2 first:mt-0 last:mb-0">
      {children}
    </p>
  ),
  h1: ({ children, ...props }) => (
    <h1 {...props} className="mt-5 mb-2 text-xl leading-snug font-semibold first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children, ...props }) => (
    <h2 {...props} className="border-border mt-6 mb-2.5 border-b pb-1.5 text-lg leading-snug font-semibold first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3 {...props} className="mt-4 mb-1.5 text-base leading-snug font-semibold first:mt-0">
      {children}
    </h3>
  ),
  ul: ({ children, ...props }) => (
    <ul {...props} className="my-2 list-disc space-y-1 pl-5">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol {...props} className="my-2 list-decimal space-y-1 pl-5">
      {children}
    </ol>
  ),
  blockquote: ({ children }) => (
    <blockquote
      role="note"
      className="bg-muted text-foreground my-3 flex gap-2.5 rounded-lg px-3 py-2.5 first:mt-0 last:mb-0"
    >
      <Info className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 [&>p]:my-1 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0">{children}</div>
    </blockquote>
  ),
  hr: (props) => <hr {...props} className="border-border my-3" />,
  code: ({ children, ...props }) => (
    <code {...props} className="bg-muted rounded px-1 py-0.5 font-mono text-[0.85em]">
      {children}
    </code>
  ),
  pre: ({ children }) => {
    const filho = Children.toArray(children)[0]
    const classe = isValidElement<{ className?: string }>(filho) ? filho.props.className : undefined
    const linguagem = /language-([\w+#-]+)/.exec(classe ?? '')?.[1] ?? null
    return <BlocoCodigo linguagem={linguagem} codigo={textoDoNo(children).replace(/\n$/, '')} />
  },
  table: TabelaMarkdown,
  th: CabecalhoDaTabela,
  td: CelulaDaTabela,
  tr: ({ children, ...props }) => (
    <tr {...props} className="[&:last-child>td]:border-b-0">
      {children}
    </tr>
  ),
}

/** Dentro da seção "Fontes", a lista vira chips clicáveis (nome e domínio de cada fonte). */
const COMPONENTES_DE_FONTES: Components = {
  ...COMPONENTES,
  a: ChipDeFonte,
  ul: ListaDeFontes,
  ol: ListaDeFontes,
  li: ItemDeFonte,
}

/**
 * Um bloco por parágrafo/elemento de nível superior. Memoizado por `texto`:
 * como só o último bloco de `dividirEmBlocos` cresce a cada token, os
 * anteriores chegam aqui com a mesma string toda vez e o React pula o
 * reparse — só o bloco aberto é reparseado a cada delta.
 */
const BlocoMarkdown = memo(function BlocoMarkdown({
  texto,
  fontes,
  aberto,
}: {
  texto: string
  fontes: boolean
  /** É o último bloco de uma resposta ainda em escrita. */
  aberto: boolean
}) {
  return (
    <EscritaContexto.Provider value={aberto}>
      <Markdown remarkPlugins={[remarkGfm]} components={fontes ? COMPONENTES_DE_FONTES : COMPONENTES}>
        {texto}
      </Markdown>
    </EscritaContexto.Provider>
  )
})

interface MarkdownMensagemProps {
  readonly texto: string
  /** A resposta ainda está chegando: o último bloco é fechado antes de desenhar (nada de `**` cru). */
  readonly emEscrita?: boolean
}

export function MarkdownMensagem({ texto, emEscrita = false }: MarkdownMensagemProps): ReactNode {
  const blocos = useMemo(() => dividirEmBlocos(texto), [texto])
  const dasFontes = useMemo(() => blocosDeFontes(blocos), [blocos])

  return (
    <div className="text-sm leading-relaxed break-words">
      {blocos.map((bloco, indice) => {
        // O bloco aberto não decide chips: a lista de fontes ainda pode ganhar um item sem link.
        const aberto = emEscrita && indice === blocos.length - 1
        return (
          <BlocoMarkdown
            key={indice}
            texto={aberto ? fecharBlocoAberto(bloco) : bloco}
            fontes={!aberto && dasFontes[indice] === true && listaSoDeLinks(bloco)}
            aberto={aberto}
          />
        )
      })}
    </div>
  )
}
