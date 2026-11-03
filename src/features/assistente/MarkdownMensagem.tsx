import { memo, useMemo } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { dividirEmBlocos } from './blocos'

/**
 * Sem rehype-raw de propósito: react-markdown nunca usa innerHTML e escapa
 * HTML cru por padrão. É isso que fecha os 3 pontos de XSS do legado
 * (`marked.parse()` → `innerHTML`, o pior deles lendo de volta o
 * localStorage). Não adicionar rehype-raw — reabriria o mesmo buraco.
 */
const COMPONENTES: Components = {
  a: ({ children, ...props }) => (
    <a {...props} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
      {children}
    </a>
  ),
  p: ({ children, ...props }) => (
    <p {...props} className="my-2 first:mt-0 last:mb-0">
      {children}
    </p>
  ),
  h1: ({ children, ...props }) => (
    <h1 {...props} className="mt-4 mb-2 text-base font-semibold first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children, ...props }) => (
    <h2 {...props} className="mt-4 mb-2 text-sm font-semibold first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3 {...props} className="mt-3 mb-1.5 text-sm font-semibold first:mt-0">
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
  blockquote: ({ children, ...props }) => (
    <blockquote
      {...props}
      className="border-border text-muted-foreground my-2 border-l-2 pl-3 italic" // design-ok: citação neutra (blockquote), o caso que o antipadrão 11 permite
    >
      {children}
    </blockquote>
  ),
  hr: (props) => <hr {...props} className="border-border my-3" />,
  code: ({ children, ...props }) => (
    <code {...props} className="bg-muted rounded px-1 py-0.5 font-mono text-[0.85em]">
      {children}
    </code>
  ),
  table: ({ children, ...props }) => (
    <div className="border-border my-2 overflow-x-auto rounded-lg border">
      <table {...props} className="w-full text-xs">
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }) => (
    <thead {...props} className="bg-muted/60">
      {children}
    </thead>
  ),
  tr: ({ children, ...props }) => (
    <tr {...props} className="border-border border-b last:border-0">
      {children}
    </tr>
  ),
  th: ({ children, ...props }) => (
    <th {...props} className="px-2.5 py-1.5 text-left font-semibold">
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td {...props} className="px-2.5 py-1.5 align-top">
      {children}
    </td>
  ),
}

/**
 * Um bloco por parágrafo/elemento de nível superior. Memoizado por `texto`:
 * como só o último bloco de `dividirEmBlocos` cresce a cada token, os
 * anteriores chegam aqui com a mesma string toda vez e o React pula o
 * reparse — só o bloco aberto é reparseado a cada delta.
 */
const BlocoMarkdown = memo(function BlocoMarkdown({ texto }: { texto: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} components={COMPONENTES}>
      {texto}
    </Markdown>
  )
})

interface MarkdownMensagemProps {
  readonly texto: string
}

export function MarkdownMensagem({ texto }: MarkdownMensagemProps) {
  const blocos = useMemo(() => dividirEmBlocos(texto), [texto])

  return (
    <div className="text-sm leading-relaxed break-words">
      {blocos.map((bloco, indice) => (
        <BlocoMarkdown key={indice} texto={bloco} />
      ))}
    </div>
  )
}
