import { Paperclip, X } from 'lucide-react'

interface ChipAnexoProps {
  readonly nome: string
  readonly aoRemover: () => void
}

export function ChipAnexo({ nome, aoRemover }: ChipAnexoProps) {
  return (
    <div className="bg-primary/10 text-primary border-primary/20 mb-2 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium">
      <Paperclip className="size-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{nome}</span>
      <button
        type="button"
        onClick={aoRemover}
        aria-label="Remover anexo"
        className="hover:text-primary/70 shrink-0"
      >
        <X className="size-3.5" aria-hidden />
      </button>
    </div>
  )
}
