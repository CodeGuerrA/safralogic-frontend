import { useEffect, useState } from 'react'
import { Loader2, TriangleAlert } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface PreviewPdfDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly titulo: string
  readonly aoBuscarBlob: () => Promise<Blob>
}

/**
 * Preview de PDF por Blob, não pela URL direta do backend.
 *
 * O Spring Security responde `X-Frame-Options: DENY` em toda requisição, e o
 * navegador recusa renderizar isso num iframe (fica em branco, mesmo a mesma
 * URL abrindo normal numa aba nova). O arquivo baixado como Blob e exibido
 * por `blob:` é same-origin da página e escapa do X-Frame-Options — mesmo
 * contorno que o legado já usava.
 */
export function PreviewPdfDialog({
  aberto,
  aoMudarAberto,
  titulo,
  aoBuscarBlob,
}: PreviewPdfDialogProps) {
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'erro'>('carregando')
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!aberto) return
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
  }, [aberto])

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  return (
    <Dialog
      open={aberto}
      onOpenChange={(novoAberto) => {
        if (!novoAberto) setUrl(null)
        aoMudarAberto(novoAberto)
      }}
    >
      <DialogContent className="max-h-[calc(100%-4rem)] max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate">{titulo}</DialogTitle>
        </DialogHeader>

        <div className="mt-4 h-[65vh]">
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
              src={url}
              title={titulo}
              className="border-border h-full w-full rounded-lg border"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
