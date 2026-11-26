import { useCallback, useState } from 'react'
import type { Operacao } from '@/api/tipos'
import { diasEntre } from '@/lib/datas'
import { hojeIso } from '@/relogio'
import { distribuirMarcas, type MarcaDeGrupo } from './agruparMarcas'
import { MarcaDoGrupo, PainelDoGrupo } from './GrupoDeMarcas'
import {
  LegendaDasMarcas,
  ListaDoLeitorDeTela,
  MarcaDaOperacao,
  TAMANHO_MARCA,
} from './MarcasDaLinha'
import { situacaoDe } from './situacaoDaOperacao'
import { useLarguraDoTrilho } from './useLarguraDoTrilho'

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
const ALTURA_FAIXA = 40
const MARGEM = TAMANHO_MARCA / 2 + 4
const LARGURA_MES_MIN = 44

function somarDias(iso: string, dias: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number)
  const data = new Date(ano!, mes! - 1, dia! + dias)
  const m = String(data.getMonth() + 1).padStart(2, '0')
  const d = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${m}-${d}`
}

interface LinhaDaSafraProps {
  /** As operações da safra (ou do talhão, sem safra aberta). */
  readonly operacoes: readonly Operacao[]
  /** Início da safra atual; sem ele, a operação mais antiga abre o trilho. */
  readonly inicio?: string | null
  readonly carregando?: boolean
  /** A última largura medida do trilho, para a linha nascer na medida certa (CLS). */
  readonly larguraInicial?: number
  /** Avisa cada largura medida, para quem monta a linha guardá-la. */
  readonly aoMedir?: (largura: number) => void
}

export function LinhaDaSafra({
  operacoes,
  inicio,
  carregando = false,
  larguraInicial,
  aoMedir,
}: LinhaDaSafraProps) {
  const hoje = hojeIso()
  const { ref, largura } = useLarguraDoTrilho(larguraInicial, aoMedir)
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
          return (
            <MarcaDaOperacao
              key={operacao.id}
              operacao={operacao}
              situacao={situacao}
              esquerda={naTela(marca) - TAMANHO_MARCA / 2}
              topo={faixa * ALTURA_FAIXA}
            />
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
          aoFechar={fecharGrupo}
        />
      )}

      <LegendaDasMarcas comGrupo={marcas.some((m) => m.tipo === 'grupo')} />

      <ListaDoLeitorDeTela operacoes={ordenadas} hoje={hoje} />
    </div>
  )
}
