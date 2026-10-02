import { useEffect, useState } from 'react'
import { Loader2, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

interface VisorPdfProps {
  readonly titulo: string
  readonly aoBuscarBlob: () => Promise<Blob>
  /** Busca só quando visível: o diálogo fechado não baixa o PDF. */
  readonly ativo?: boolean
  readonly className?: string
}

/**
 * PDF por Blob, não pela URL direta do backend.
 *
 * O Spring Security responde `X-Frame-Options: DENY` em toda requisição, e o
 * navegador recusa renderizar isso num iframe (fica em branco, mesmo a mesma
 * URL abrindo normal numa aba nova). O arquivo baixado como Blob e exibido
 * por `blob:` é same-origin da página e escapa do X-Frame-Options — mesmo
 * contorno que o legado já usava.
 */
export function VisorPdf({
  titulo,
  aoBuscarBlob,
  ativo = true,
  className,
}: VisorPdfProps) {
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'erro'>('carregando')
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!ativo) return
    let cancelado = false
    setEstado('carregando')

    aoBuscarBlob()
      .then((blob) => {
        if (cancelado) return
        setUrl(URL.createObjectURL(blob))
        setEstado('pronto')
      })
      .catch(() => {
        if (!cancelado) setEstado('erro')
      })

    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo])

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  return (
    <div className={cn('h-full', className)}>
      {estado === 'carregando' && (
        <div className="text-muted-foreground grid h-full place-items-center gap-2">
          <Loader2 className="size-6 animate-spin" aria-hidden />
          <span className="text-sm">Carregando PDF...</span>
        </div>
      )}
      {estado === 'erro' && (
        <div className="text-muted-foreground grid h-full place-items-center gap-2 text-center">
          <TriangleAlert className="size-6" aria-hidden />
          <span className="text-sm">Não foi possível carregar o PDF.</span>
        </div>
      )}
      {estado === 'pronto' && url && (
        <iframe
          // Sem a coluna de miniaturas e na largura da página: o espaço é do laudo.
          src={`${url}#navpanes=0&view=FitH`}
          title={titulo}
          className="border-border h-full w-full rounded-lg border"
        />
      )}
    </div>
  )
}
