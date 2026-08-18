import { useState, type ComponentProps, type DragEvent } from 'react'
import { cn } from '@/lib/utils'

interface DropzoneProps extends Readonly<ComponentProps<'label'>> {
  readonly aoSoltarArquivos?: (arquivos: FileList) => void
}

export function Dropzone({
  className,
  aoSoltarArquivos,
  onDragOver,
  onDragLeave,
  onDrop,
  ...props
}: DropzoneProps) {
  const [arrastando, setArrastando] = useState(false)

  function segurarArraste(evento: DragEvent<HTMLLabelElement>, sobre: boolean) {
    evento.preventDefault()
    setArrastando(sobre)
  }

  return (
    <label
      className={cn(
        'border-border hover:bg-muted/40 flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center transition-colors',
        arrastando && 'border-primary bg-primary-subtle/50',
        className,
      )}
      onDragOver={(evento) => {
        segurarArraste(evento, true)
        onDragOver?.(evento)
      }}
      onDragLeave={(evento) => {
        segurarArraste(evento, false)
        onDragLeave?.(evento)
      }}
      onDrop={(evento) => {
        segurarArraste(evento, false)
        if (evento.dataTransfer.files.length) aoSoltarArquivos?.(evento.dataTransfer.files)
        onDrop?.(evento)
      }}
      {...props}
    />
  )
}

export function DropzoneFile({ className, ...props }: ComponentProps<'label'>) {
  return (
    <label
      className={cn(
        'border-border bg-muted/40 flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm',
        className,
      )}
      {...props}
    />
  )
}
