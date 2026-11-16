import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { Operacao } from '@/api/tipos'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { formatarData, plural } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import type { MarcaDeGrupo, Situacao } from './agruparMarcas'
import { TEXTO_SITUACAO } from './situacaoDaOperacao'
import { Selo } from './MarcasDaLinha'

/*
 * O grupo de operações que não coube no trilho: a marca com o número e o pior estado,
 * e o painel que abre a lista daquelas operações (gaveta no celular, popover no
 * computador). Só o grupo é um botão; as marcas simples são aria-hidden.
 */

function contagemPorSituacao(grupo: MarcaDeGrupo<Operacao>): string {
  const total = (s: Situacao) => grupo.itens.filter((i) => i.situacao === s).length
  const atrasadas = total('atrasada')
  const aFazer = total('pendente')
  const feitas = total('feita')
  return [
    atrasadas > 0 && `${atrasadas} ${plural(atrasadas, 'atrasada', 'atrasadas')}`,
    aFazer > 0 && `${aFazer} a fazer`,
    feitas > 0 && `${feitas} ${plural(feitas, 'feita', 'feitas')}`,
  ]
    .filter(Boolean)
    .join(', ')
}

function descreverGrupo(grupo: MarcaDeGrupo<Operacao>): string {
  const datas = grupo.itens.map((i) => i.item.date)
  const primeira = formatarData(datas[0]).slice(0, 5)
  const ultima = formatarData(datas[datas.length - 1]).slice(0, 5)
  const quando = primeira === ultima ? `em ${primeira}` : `entre ${primeira} e ${ultima}`
  return `${grupo.itens.length} operações ${quando}, ${contagemPorSituacao(grupo)}`
}

/** A marca do que não coube: o número escrito e o pior estado de dentro. */
export function MarcaDoGrupo({
  grupo,
  esquerda,
  topo,
  aberto,
  aoAbrir,
}: {
  readonly grupo: MarcaDeGrupo<Operacao>
  readonly esquerda: number
  readonly topo: number
  readonly aberto: boolean
  readonly aoAbrir: (ancora: HTMLElement) => void
}) {
  return (
    <button
      type="button"
      aria-label={descreverGrupo(grupo)}
      aria-haspopup="dialog"
      aria-expanded={aberto}
      onClick={(e) => aoAbrir(e.currentTarget)}
      className="rounded-controle absolute grid size-11 place-items-center"
      style={{ left: esquerda, top: topo }}
    >
      <span
        aria-hidden
        className={cn(
          'rounded-controle text-meta relative grid size-8 place-items-center border-2 font-semibold tabular-nums',
          grupo.situacao === 'feita'
            ? 'bg-foreground text-background border-transparent'
            : 'bg-card text-foreground border-foreground',
          grupo.situacao === 'atrasada' && 'border-dashed',
        )}
      >
        {grupo.itens.length}
        <Selo situacao={grupo.situacao} />
      </span>
    </button>
  )
}

/** As operações do grupo: tipo com ícone, data e situação escrita. */
function ListaDoGrupo({ grupo }: { readonly grupo: MarcaDeGrupo<Operacao> }) {
  return (
    <ul className="divide-border divide-y">
      {grupo.itens.map(({ item: o, situacao }) => {
        const { icone: Icone, cor, rotulo } = APARENCIA_OPERACAO[o.type]
        return (
          <li key={o.id} className="flex min-h-11 items-center gap-3 py-2">
            <Icone className="size-4 shrink-0" style={{ color: cor }} aria-hidden />
            <span className="text-corpo min-w-0 flex-1 truncate">{rotulo}</span>
            <span className="text-meta text-muted-foreground tabular-nums">
              {formatarData(o.date)}
            </span>
            <span
              className={cn(
                'text-meta w-16 text-right font-medium',
                situacao === 'atrasada'
                  ? 'text-destructive-strong'
                  : 'text-muted-foreground',
              )}
            >
              {TEXTO_SITUACAO[situacao]}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

const LARGURA_PAINEL = 320

/*
 * No celular, a gaveta de baixo (Sheet: foco preso, Esc e volta do foco de fábrica).
 * No computador, um painel ancorado na marca, sem fundo escurecido, com Esc, toque
 * fora e Tab fechando e devolvendo o foco à marca.
 */
export function PainelDoGrupo({
  grupo,
  ancora,
  aoFechar,
}: {
  readonly grupo: MarcaDeGrupo<Operacao>
  readonly ancora: HTMLElement
  readonly aoFechar: () => void
}) {
  const telaPequena = useTelaPequena()
  const titulo = `${grupo.itens.length} operações`
  if (telaPequena) {
    return (
      <Sheet open onOpenChange={(aberto) => !aberto && aoFechar()}>
        <SheetContent
          lado="baixo"
          className="p-4"
          onCloseAutoFocus={(e) => {
            // O Radix devolveria o foco a quem estava focado ao abrir, e no toque o botão
            // nem sempre recebe foco; a marca que abriu é quem deve recebê-lo.
            e.preventDefault()
            ancora.focus()
          }}
        >
          <SheetTitle className="text-destaque pr-12 font-semibold">{titulo}</SheetTitle>
          <SheetDescription className="sr-only">{descreverGrupo(grupo)}</SheetDescription>
          <div className="mt-2 overflow-y-auto">
            <ListaDoGrupo grupo={grupo} />
          </div>
        </SheetContent>
      </Sheet>
    )
  }
  return (
    <PopoverDoGrupo grupo={grupo} ancora={ancora} titulo={titulo} aoFechar={aoFechar} />
  )
}

function PopoverDoGrupo({
  grupo,
  ancora,
  titulo,
  aoFechar,
}: {
  readonly grupo: MarcaDeGrupo<Operacao>
  readonly ancora: HTMLElement
  readonly titulo: string
  readonly aoFechar: () => void
}) {
  const painel = useRef<HTMLDivElement>(null)
  const retangulo = ancora.getBoundingClientRect()
  const esquerda = Math.min(
    Math.max(8, retangulo.left + retangulo.width / 2 - LARGURA_PAINEL / 2),
    window.innerWidth - LARGURA_PAINEL - 8,
  )
  const abaixo = window.innerHeight - retangulo.bottom
  const emBaixo = abaixo >= 240 || abaixo >= retangulo.top
  const posicaoVertical = emBaixo
    ? { top: retangulo.bottom + 4, maxHeight: Math.max(abaixo - 16, 160) }
    : {
        bottom: window.innerHeight - retangulo.top + 4,
        maxHeight: Math.max(retangulo.top - 16, 160),
      }

  useEffect(() => {
    painel.current?.focus()
    const fechar = () => {
      aoFechar()
      ancora.focus()
    }
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        e.preventDefault()
        fechar()
      }
    }
    const aoTocarFora = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (painel.current?.contains(alvo) || ancora.contains(alvo)) return
      aoFechar()
    }
    const aoMudarTela = () => aoFechar()
    document.addEventListener('keydown', aoTeclar)
    document.addEventListener('pointerdown', aoTocarFora)
    window.addEventListener('resize', aoMudarTela)
    window.addEventListener('scroll', aoMudarTela, true)
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.removeEventListener('pointerdown', aoTocarFora)
      window.removeEventListener('resize', aoMudarTela)
      window.removeEventListener('scroll', aoMudarTela, true)
    }
  }, [ancora, aoFechar])

  return createPortal(
    <div
      ref={painel}
      role="dialog"
      aria-label={titulo}
      tabIndex={-1}
      className="painel-grupo bg-card border-border rounded-cartao fixed z-50 flex flex-col overflow-hidden border p-3 shadow-lg outline-none" // design-ok: o painel só recebe foco programático; Esc e Tab o fecham
      style={{ left: esquerda, width: LARGURA_PAINEL, ...posicaoVertical }}
    >
      <div className="flex items-center justify-between">
        <h4 className="text-corpo font-semibold">{titulo}</h4>
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => {
            aoFechar()
            ancora.focus()
          }}
          className="hover:bg-muted rounded-controle -mr-2 grid size-11 place-items-center"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="overflow-y-auto">
        <ListaDoGrupo grupo={grupo} />
      </div>
    </div>,
    document.body,
  )
}

const CONSULTA_CELULAR = '(max-width: 767px)'

function useTelaPequena(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      if (typeof window.matchMedia !== 'function') return () => {}
      const lista = window.matchMedia(CONSULTA_CELULAR)
      lista.addEventListener('change', avisar)
      return () => lista.removeEventListener('change', avisar)
    },
    () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia(CONSULTA_CELULAR).matches,
    () => false,
  )
}
