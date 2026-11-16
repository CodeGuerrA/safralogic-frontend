import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Check, X } from 'lucide-react'
import type { Operacao } from '@/api/tipos'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { diasEntre, hojeIso } from '@/lib/datas'
import { formatarData, plural } from '@/lib/formatadores'
import { cn } from '@/lib/utils'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { estaAtrasada } from '@/features/operacoes/situacao'
import { distribuirMarcas, type MarcaDeGrupo, type Situacao } from './agruparMarcas'

/*
 * A linha da safra: o tempo da safra num trilho só, da primeira data até depois da
 * última, com cada operação na sua data e uma marca em "Hoje". Mostra o que
 * nenhuma lista mostra: o ritmo (o que já foi, o que falta, o buraco entre uma
 * operação e outra). As marcas são aria-hidden e o leitor de tela lê a lista abaixo; só
 * o grupo (o que não coube) é um botão, que abre a lista daquelas operações.
 */

const MESES = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
]
const TAMANHO_MARCA = 32
const ALTURA_FAIXA = 40
const MARGEM = TAMANHO_MARCA / 2 + 4
const LARGURA_MES_MIN = 44

function situacaoDe(operacao: Operacao, hoje: string): Situacao {
  if (operacao.status === 'COMPLETED') return 'feita'
  return estaAtrasada(operacao, hoje) ? 'atrasada' : 'pendente'
}

const TEXTO_SITUACAO: Record<Situacao, string> = {
  feita: 'feita',
  atrasada: 'atrasada',
  pendente: 'a fazer',
}

function somarDias(iso: string, dias: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number)
  const data = new Date(ano!, mes! - 1, dia! + dias)
  const m = String(data.getMonth() + 1).padStart(2, '0')
  const d = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${m}-${d}`
}

/*
 * A última largura medida do trilho. O trilho tem altura própria (uma faixa de marcas a
 * mais quando a largura aperta) e ela depende da largura, que só se sabe depois de
 * pintar. Sem palpite, o primeiro quadro usava 320 px, nascia com duas faixas (120 px) e
 * encolhia para uma (80 px) no quadro seguinte, empurrando a caixa das abas 40 px para
 * cima (CLS 0,08 a 1440 px). O esqueleto da própria linha mede a largura enquanto a
 * ficha carrega; a linha pronta já nasce com ela.
 */
let larguraConhecida = 320

/*
 * Mede o trilho quando ele aparece. Ref de callback, não useRef: enquanto carrega o
 * trilho ainda não existe, e um efeito que só roda na montagem nunca o mediria (a
 * largura ficava presa em 320 px e as marcas, espremidas à esquerda).
 */
function useLargura() {
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  const [largura, setLargura] = useState(() => larguraConhecida)
  useEffect(() => {
    if (!el) return
    const medir = () => {
      if (el.clientWidth <= 0) return
      larguraConhecida = el.clientWidth
      setLargura(el.clientWidth)
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [el])
  return { ref: setEl, largura }
}

interface LinhaDaSafraProps {
  /** As operações da safra (ou do talhão, sem safra aberta). */
  readonly operacoes: readonly Operacao[]
  /** Início da safra atual; sem ele, a operação mais antiga abre o trilho. */
  readonly inicio?: string | null
  readonly carregando?: boolean
}

export function LinhaDaSafra({
  operacoes,
  inicio,
  carregando = false,
}: LinhaDaSafraProps) {
  const hoje = hojeIso()
  const { ref, largura } = useLargura()
  const telaPequena = useTelaPequena()
  const [aberto, setAberto] = useState<{ chave: string; ancora: HTMLElement } | null>(
    null,
  )
  const fecharGrupo = useCallback(() => setAberto(null), [])

  const ordenadas = [...operacoes].sort((a, b) =>
    `${a.date} ${a.hora}`.localeCompare(`${b.date} ${b.hora}`),
  )

  const titulo = <h3 className="text-destaque font-semibold">Linha da safra</h3>

  if (carregando) {
    return (
      <div ref={ref}>
        {titulo}
        <div aria-hidden className="bg-muted rounded-controle mt-4 h-24 animate-pulse" />
      </div>
    )
  }

  if (ordenadas.length === 0) {
    return (
      <div ref={ref}>
        {titulo}
        <p className="text-corpo text-muted-foreground mt-3">
          Nenhuma operação nesta safra ainda
        </p>
      </div>
    )
  }

  const datas = [...ordenadas.map((o) => o.date), hoje]
  if (inicio) datas.push(inicio)
  datas.sort()
  const primeira = datas[0]!
  const ultima = datas[datas.length - 1]!
  const folga = Math.max(3, Math.round(diasEntre(primeira, ultima) * 0.04))
  const comeco = somarDias(primeira, -folga)
  const total = diasEntre(comeco, somarDias(ultima, folga))
  const util = Math.max(largura - MARGEM * 2, 1)
  const pixelsPorDia = util / total
  const posicao = (dias: number) => MARGEM + dias * pixelsPorDia
  const naTela = (m: { x: number }) => MARGEM + m.x

  const marcas = distribuirMarcas(
    ordenadas.map((operacao) => ({
      item: operacao,
      situacao: situacaoDe(operacao, hoje),
      dias: diasEntre(comeco, operacao.date),
    })),
    pixelsPorDia,
  )
  const faixas = Math.max(...marcas.map((m) => m.faixa)) + 1

  // Um rótulo por mês, e só os que cabem sem encostar no vizinho.
  const [anoIni, mesIni] = comeco.split('-').map(Number)
  const fim = somarDias(comeco, total)
  const meses: { rotulo: string; dias: number }[] = []
  for (let a = anoIni!, m = mesIni! - 1; ; m++) {
    if (m > 11) {
      m = 0
      a++
    }
    const primeiroDoMes = `${a}-${String(m + 1).padStart(2, '0')}-01`
    if (primeiroDoMes > fim) break
    const dias = Math.max(diasEntre(comeco, primeiroDoMes), 0)
    meses.push({
      rotulo: m === 0 || meses.length === 0 ? `${MESES[m]} ${a}` : MESES[m]!,
      dias,
    })
  }
  const passo = Math.max(1, Math.ceil(LARGURA_MES_MIN / (pixelsPorDia * 30.4)))
  const mesesVisiveis = meses.filter((_, i) => i % passo === 0)

  const grupoAberto = marcas.find(
    (m): m is MarcaDeGrupo<Operacao> =>
      m.tipo === 'grupo' && aberto?.chave === `${m.faixa}-${m.x}`,
  )
  const xHoje = posicao(diasEntre(comeco, hoje))
  const alturaMarcas = faixas * ALTURA_FAIXA

  return (
    <div ref={ref}>
      {titulo}

      <div className="relative mt-4" style={{ height: alturaMarcas + 40 }}>
        {/* Trilho e marca de hoje */}
        <div
          aria-hidden
          className="bg-border absolute h-px"
          style={{ left: MARGEM, right: MARGEM, top: TAMANHO_MARCA / 2 }}
        />
        <div
          aria-hidden
          className="bg-foreground absolute w-px"
          style={{ left: xHoje, top: 0, height: alturaMarcas }}
        />
        <span
          aria-hidden
          className="text-meta text-foreground bg-card absolute -translate-x-1/2 px-1 font-medium"
          style={{ left: xHoje, top: alturaMarcas - 2 }}
        >
          Hoje
        </span>

        {marcas.map((marca) => {
          if (marca.tipo === 'grupo') {
            const chave = `${marca.faixa}-${marca.x}`
            return (
              <MarcaDoGrupo
                key={chave}
                grupo={marca}
                esquerda={naTela(marca) - 22}
                topo={marca.faixa * ALTURA_FAIXA - 6}
                aberto={aberto?.chave === chave}
                aoAbrir={(ancora) =>
                  setAberto((atual) =>
                    atual?.chave === chave ? null : { chave, ancora },
                  )
                }
              />
            )
          }
          const { item: operacao, situacao, faixa } = marca
          const { icone: Icone, cor, rotulo } = APARENCIA_OPERACAO[operacao.type]
          const feita = situacao === 'feita'
          return (
            <span
              key={operacao.id}
              aria-hidden
              title={`${rotulo}, ${formatarData(operacao.date)}, ${TEXTO_SITUACAO[situacao]}`}
              className={cn(
                'rounded-controle absolute grid place-items-center border-2',
                feita ? 'border-transparent text-white' : 'bg-card',
                situacao === 'atrasada' && 'border-dashed',
              )}
              style={{
                left: naTela(marca) - TAMANHO_MARCA / 2,
                top: faixa * ALTURA_FAIXA,
                width: TAMANHO_MARCA,
                height: TAMANHO_MARCA,
                color: feita ? undefined : cor,
                borderColor: feita ? undefined : cor,
                backgroundColor: feita ? cor : undefined,
              }}
            >
              <Icone className="size-4" />
              <Selo situacao={situacao} />
            </span>
          )
        })}

        {/* Meses */}
        <div
          aria-hidden
          className="absolute inset-x-0"
          style={{ top: alturaMarcas + 18 }}
        >
          {mesesVisiveis.map((mes) => (
            <span
              key={`${mes.rotulo}-${mes.dias}`}
              className="text-meta text-muted-foreground absolute -translate-x-0 whitespace-nowrap"
              style={{ left: posicao(mes.dias) - 2 }}
            >
              {mes.rotulo}
            </span>
          ))}
        </div>
      </div>

      {grupoAberto && (
        <PainelDoGrupo
          grupo={grupoAberto}
          ancora={aberto!.ancora}
          telaPequena={telaPequena}
          aoFechar={fecharGrupo}
        />
      )}

      {/* A legenda repete a forma da marca (quadrado, contorno, tracejado e o selo), em neutro. */}
      <ul
        aria-hidden
        className="text-meta text-muted-foreground mt-3 flex flex-wrap gap-x-5 gap-y-1"
      >
        <li className="flex items-center gap-2">
          <Amostra situacao="feita" />
          Feita
        </li>
        <li className="flex items-center gap-2">
          <Amostra situacao="afazer" />A fazer
        </li>
        <li className="flex items-center gap-2">
          <Amostra situacao="atrasada" />
          Atrasada
        </li>
        {marcas.some((m) => m.tipo === 'grupo') && (
          <li className="flex items-center gap-2">
            <span className="rounded-controle border-muted-foreground text-meta grid size-4 place-items-center border-2 font-semibold">
              N
            </span>
            Várias operações juntas, com o pior estado
          </li>
        )}
      </ul>

      <ol className="sr-only">
        {ordenadas.map((o) => (
          <li key={o.id}>
            {APARENCIA_OPERACAO[o.type].rotulo}, {formatarData(o.date)}, {o.hora},{' '}
            {TEXTO_SITUACAO[situacaoDe(o, hoje)]}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Amostra({ situacao }: { readonly situacao: 'feita' | 'afazer' | 'atrasada' }) {
  return (
    <span
      className={cn(
        'rounded-controle border-muted-foreground relative size-4 border-2',
        situacao === 'feita' && 'bg-muted-foreground',
        situacao === 'atrasada' && 'border-dashed',
      )}
    >
      {situacao !== 'afazer' && (
        <span
          className={cn(
            'absolute -right-1.5 -bottom-1.5 grid size-3 place-items-center rounded-full',
            situacao === 'feita'
              ? 'bg-success text-success-foreground'
              : 'bg-destructive text-destructive-foreground',
          )}
        >
          {situacao === 'feita' ? (
            <Check className="size-2" />
          ) : (
            <AlertTriangle className="size-2" />
          )}
        </span>
      )}
    </span>
  )
}

/** Selo no canto da marca: o estado também em forma, nunca só em cor. */
function Selo({ situacao }: { readonly situacao: Situacao }) {
  if (situacao === 'pendente') return null
  return (
    <span
      className={cn(
        'absolute -right-1.5 -bottom-1.5 grid size-4 place-items-center rounded-full',
        situacao === 'atrasada'
          ? 'bg-destructive text-destructive-foreground'
          : 'bg-success text-success-foreground',
      )}
    >
      {situacao === 'atrasada' ? (
        <AlertTriangle className="size-2.5" />
      ) : (
        <Check className="size-2.5" />
      )}
    </span>
  )
}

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
function MarcaDoGrupo({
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
  const hoje = hojeIso()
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
                estaAtrasada(o, hoje)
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
function PainelDoGrupo({
  grupo,
  ancora,
  telaPequena,
  aoFechar,
}: {
  readonly grupo: MarcaDeGrupo<Operacao>
  readonly ancora: HTMLElement
  readonly telaPequena: boolean
  readonly aoFechar: () => void
}) {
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
