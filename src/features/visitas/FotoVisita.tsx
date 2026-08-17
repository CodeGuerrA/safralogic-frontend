import { useQuery } from '@tanstack/react-query'
import { buscarFotoVisita } from '@/api/recursos'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface FotoVisitaProps {
  objectKey: string
  className?: string
  alt?: string
  onClick?: () => void
}

/** Busca a foto (chave do MinIO) via cliente autenticado e monta um blob URL — não dá pra usar <img src> direto, ver `buscarFotoVisita`. */
export function FotoVisita({ objectKey, className, alt, onClick }: FotoVisitaProps) {
  const { data: url, isPending } = useQuery({
    queryKey: ['foto-visita', objectKey],
    queryFn: () => buscarFotoVisita(objectKey),
    staleTime: Infinity,
  })

  if (isPending || !url) return <Skeleton className={cn('shrink-0', className)} />

  return (
    <img
      src={url}
      alt={alt ?? 'Foto da visita'}
      className={cn('cursor-pointer object-cover', className)}
      onClick={onClick}
    />
  )
}
