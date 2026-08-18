import { cn } from '@/lib/utils'

interface AvatarProps {
  readonly nome: string
  readonly className?: string
}

/**
 * Iniciais em círculo, como âncora visual da linha.
 *
 * A cor é derivada do próprio nome, não sorteada: o mesmo produtor tem sempre
 * a mesma cor, em toda tela onde aparecer. Cor instável entre renders vira
 * ruído em vez de ajuda.
 *
 * A paleta é a de operações porque são as seis cores do sistema já checadas
 * para conviver — aqui elas só distinguem registros, sem significar tipo.
 */
const PALETA = [
  'bg-op-plantio',
  'bg-op-colheita',
  'bg-op-pulverizacao',
  'bg-op-adubacao',
  'bg-op-calagem',
  'bg-op-outro',
] as const

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : ''
  return (primeira + ultima).toUpperCase()
}

/*
 * djb2, não soma simples.
 *
 * Somar códigos agrupa demais: nomes brasileiros compartilham muitas letras e
 * três de cada quatro caíam na mesma cor, o que anula o propósito de
 * distinguir. O djb2 mistura posição com valor e espalha bem em amostras
 * pequenas. Continua determinístico — o mesmo nome dá sempre a mesma cor.
 */
function corDoNome(nome: string) {
  let hash = 5381
  for (const c of nome) hash = (hash * 33) ^ c.charCodeAt(0)
  return PALETA[Math.abs(hash) % PALETA.length]
}

export function Avatar({ nome, className }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white',
        corDoNome(nome),
        className,
      )}
    >
      {iniciais(nome)}
    </span>
  )
}
