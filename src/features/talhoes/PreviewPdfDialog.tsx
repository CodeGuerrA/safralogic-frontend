import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { VisorPdf } from './VisorPdf'

interface PreviewPdfDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly titulo: string
  readonly aoBuscarBlob: () => Promise<Blob>
}

export function PreviewPdfDialog({
  aberto,
  aoMudarAberto,
  titulo,
  aoBuscarBlob,
}: PreviewPdfDialogProps) {
  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="max-h-[calc(100%-4rem)] max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate">{titulo}</DialogTitle>
        </DialogHeader>

        <div className="mt-4 h-[65vh]">
          {/* Monta só aberto: fechar descarta a URL do blob junto com o visor. */}
          {aberto && <VisorPdf titulo={titulo} aoBuscarBlob={aoBuscarBlob} />}
        </div>
      </DialogContent>
    </Dialog>
  )
}
