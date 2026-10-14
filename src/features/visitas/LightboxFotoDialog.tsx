import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface FotoLightboxItem {
  url: string
  nome: string
}

interface LightboxFotoDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly fotos: FotoLightboxItem[]
  readonly indiceInicial: number
  readonly titulo?: string
}

export function LightboxFotoDialog({
  aberto,
  aoMudarAberto,
  fotos,
  indiceInicial,
  titulo = 'Evidência fotográfica',
}: LightboxFotoDialogProps) {
  const [indice, setIndice] = useState(indiceInicial)

  // Abrir de novo (ou em outra foto) começa pela foto escolhida; ajuste durante a
  // renderização, sem efeito (react.dev, "You Might Not Need an Effect").
  const [origem, setOrigem] = useState({ indiceInicial, aberto })
  if (origem.indiceInicial !== indiceInicial || origem.aberto !== aberto) {
    setOrigem({ indiceInicial, aberto })
    setIndice(indiceInicial)
  }

  const foto = fotos[indice]
  if (!aberto || !foto) return null

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {titulo}
            {fotos.length > 1 && ` (${indice + 1}/${fotos.length})`}
          </DialogTitle>
        </DialogHeader>

        <div className="relative mt-4">
          <img
            src={foto.url}
            alt={foto.nome}
            className="bg-muted mx-auto max-h-[60vh] w-full rounded-lg object-contain"
          />
          {fotos.length > 1 && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute top-1/2 left-2 -translate-y-1/2"
                aria-label="Foto anterior"
                onClick={() => setIndice((i) => (i - 1 + fotos.length) % fotos.length)}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute top-1/2 right-2 -translate-y-1/2"
                aria-label="Próxima foto"
                onClick={() => setIndice((i) => (i + 1) % fotos.length)}
              >
                <ChevronRight aria-hidden />
              </Button>
            </>
          )}
        </div>
        <p className="text-muted-foreground mt-2 truncate text-xs">{foto.nome}</p>
      </DialogContent>
    </Dialog>
  )
}
