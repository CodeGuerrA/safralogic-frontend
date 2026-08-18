import { useState } from 'react'
import { RotateCcw, Upload, X } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Dropzone } from '@/components/ui/dropzone'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { LightboxFotoDialog } from './LightboxFotoDialog'
import type { FotoDraft } from './tipos'

const MAX_FOTOS = 8
const TAMANHO_MAXIMO_BYTES = 4 * 1024 * 1024
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp']

interface GaleriaFotosVisitaProps {
  readonly fotos: FotoDraft[]
  readonly aoMudar: (fotos: FotoDraft[]) => void
  readonly somenteLeitura?: boolean
  readonly carregando?: boolean
}

export function GaleriaFotosVisita({
  fotos,
  aoMudar,
  somenteLeitura = false,
  carregando = false,
}: GaleriaFotosVisitaProps) {
  const [erro, setErro] = useState<string | null>(null)
  const [lightboxAberto, setLightboxAberto] = useState(false)
  const [indiceLightbox, setIndiceLightbox] = useState(0)

  const ativas = fotos.filter((f) => !f.marcadaParaRemocao)

  function processarArquivos(arquivos: FileList) {
    setErro(null)
    const slots = MAX_FOTOS - ativas.length
    if (slots <= 0) {
      setErro(`Limite de ${MAX_FOTOS} fotos por visita.`)
      return
    }

    const novos: FotoDraft[] = []
    Array.from(arquivos)
      .slice(0, slots)
      .forEach((arquivo) => {
        if (!TIPOS_PERMITIDOS.includes(arquivo.type)) {
          setErro('Formato inválido. Use JPG, PNG ou WEBP.')
          return
        }
        if (arquivo.size > TAMANHO_MAXIMO_BYTES) {
          setErro(`Arquivo excede 4 MB: ${arquivo.name}`)
          return
        }
        novos.push({
          chave: `novo-${crypto.randomUUID()}`,
          url: URL.createObjectURL(arquivo),
          nome: arquivo.name,
          arquivoBruto: arquivo,
          marcadaParaRemocao: false,
        })
      })

    if (arquivos.length > slots) {
      setErro(`Só ${slots} foto(s) cabem no limite de ${MAX_FOTOS}.`)
    }
    if (novos.length) aoMudar([...fotos, ...novos])
  }

  function alternarRemocao(chave: string) {
    aoMudar(
      fotos.map((f) => (f.chave === chave ? { ...f, marcadaParaRemocao: !f.marcadaParaRemocao } : f)),
    )
  }

  return (
    <div className="space-y-2">
      <Label>
        Fotos ({ativas.length}/{MAX_FOTOS})
      </Label>

      {erro && <p className="text-destructive text-xs">{erro}</p>}

      {carregando ? (
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {fotos.map((foto, idx) => (
            <div
              key={foto.chave}
              className={cn(
                'border-border relative aspect-square overflow-hidden rounded-lg border',
                foto.marcadaParaRemocao && 'opacity-40',
              )}
            >
              <button
                type="button"
                className="block size-full"
                onClick={() => {
                  setIndiceLightbox(idx)
                  setLightboxAberto(true)
                }}
              >
                <img
                  src={foto.url}
                  alt={foto.nome}
                  className="size-full cursor-pointer object-cover"
                />
              </button>
              {!somenteLeitura && (
                <button
                  type="button"
                  onClick={() => alternarRemocao(foto.chave)}
                  aria-label={foto.marcadaParaRemocao ? `Restaurar ${foto.nome}` : `Remover ${foto.nome}`}
                  className="bg-card/90 text-foreground absolute top-1 right-1 grid size-6 place-items-center rounded-full shadow"
                >
                  {foto.marcadaParaRemocao ? (
                    <RotateCcw className="size-3.5" aria-hidden />
                  ) : (
                    <X className="size-3.5" aria-hidden />
                  )}
                </button>
              )}
            </div>
          ))}

          {!somenteLeitura && ativas.length < MAX_FOTOS && (
            <Dropzone
              className="aspect-square gap-1 rounded-lg p-2 text-center"
              aoSoltarArquivos={processarArquivos}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) processarArquivos(e.target.files)
                  e.target.value = ''
                }}
              />
              <Upload className="text-muted-foreground size-5" aria-hidden />
              <span className="text-muted-foreground text-[11px]">Adicionar</span>
            </Dropzone>
          )}
        </div>
      )}

      <LightboxFotoDialog
        aberto={lightboxAberto}
        aoMudarAberto={setLightboxAberto}
        fotos={fotos.map((f) => ({ url: f.url, nome: f.nome }))}
        indiceInicial={indiceLightbox}
      />
    </div>
  )
}
