import { useEffect, useId, useRef, useState } from 'react'
import type { ImagemVigor, PeriodoVigor } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { diasDesdeOInicio, imagensSemNuvem, type IndiceVigor } from './resumoDoVigor'

const ALTURA = 260
const MARGEM = { topo: 12, direita: 14, baixo: 36, esquerda: 40 }
const LARGURA_PADRAO = 640

interface GraficoVigorProps {
  readonly atual: PeriodoVigor
  readonly anterior: PeriodoVigor | null
  readonly indice: IndiceVigor
  /** Frase que o gráfico responde: vira o título para o leitor de tela. */
  readonly titulo: string
  /** Resumo em texto, para o leitor de tela (a tabela completa está ao lado do gráfico). */
  readonly resumo: string
}

const decimal = (valor: number) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Largura real do contêiner, para o texto do gráfico não encolher no celular. */
function useLargura() {
  const ref = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(LARGURA_PADRAO)

  useEffect(() => {
    const elemento = ref.current
    if (!elemento || typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(([entrada]) => {
      if (!entrada) return
      setLargura(Math.max(260, Math.round(entrada.contentRect.width)))
    })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  return { ref, largura }
}

/**
 * Linha do tempo do índice, de 0 a 1, em dias desde o início de cada safra (as duas safras
 * começam no mesmo ponto, para a comparação ser época contra época). SVG próprio: são duas
 * linhas e os marcadores, e a biblioteca de gráfico não está no projeto.
 *
 * Nada depende só da cor: a safra atual é linha cheia com círculo cheio; a anterior, linha
 * tracejada com losango pequeno; imagem com nuvem ou sombra é círculo vazio, fora da linha.
 * A tabela com os mesmos valores fica ao lado (PainelVigor).
 */
export function GraficoVigor({ atual, anterior, indice, titulo, resumo }: GraficoVigorProps) {
  const { ref, largura } = useLargura()
  const idTitulo = useId()
  const idResumo = useId()

  const area = {
    largura: largura - MARGEM.esquerda - MARGEM.direita,
    altura: ALTURA - MARGEM.topo - MARGEM.baixo,
  }

  const diasAtual = atual.observations.map((o) => diasDesdeOInicio(atual.start, o.date))
  const diasAnterior = anterior
    ? anterior.observations.map((o) => diasDesdeOInicio(anterior.start, o.date))
    : []
  const maximoDias = Math.max(30, ...diasAtual, ...diasAnterior)
  // Celular: menos marcas, para os rótulos não se tocarem.
  const passo = maximoDias > 180 || largura < 480 ? 60 : 30
  const marcasX: number[] = []
  for (let d = 0; d <= maximoDias; d += passo) marcasX.push(d)

  const x = (dias: number) => MARGEM.esquerda + (dias / maximoDias) * area.largura
  // Primeiro e último rótulo se alinham pela borda, para não saírem do desenho.
  const ancora = (dias: number) =>
    dias === 0 ? 'start' : x(dias) > largura - MARGEM.direita - 18 ? 'end' : 'middle'
  // Valor negativo (água, sombra) fica colado no zero; o valor exato está na tabela.
  const y = (valor: number) =>
    MARGEM.topo + (1 - Math.min(1, Math.max(0, valor))) * area.altura

  function caminho(periodo: PeriodoVigor) {
    return imagensSemNuvem(periodo)
      .map((o, i) => {
        const dia = diasDesdeOInicio(periodo.start, o.date)
        return `${i === 0 ? 'M' : 'L'}${x(dia).toFixed(1)} ${y(o[indice]).toFixed(1)}`
      })
      .join(' ')
  }

  const nomeIndice = indice.toUpperCase()
  const dica = (o: ImagemVigor) =>
    `${formatarData(o.date)}: ${nomeIndice} ${decimal(o[indice])}${
      o.quality === 'CLEAR'
        ? ''
        : o.quality === 'CLOUDY'
          ? ', com nuvem ou sombra'
          : ', dado duvidoso'
    }`

  return (
    <div ref={ref} className="w-full">
      <svg
        width={largura}
        height={ALTURA}
        viewBox={`0 0 ${largura} ${ALTURA}`}
        role="img"
        aria-labelledby={`${idTitulo} ${idResumo}`}
        className="block max-w-full"
      >
        <title id={idTitulo}>{titulo}</title>
        <desc id={idResumo}>{resumo}</desc>

        {[0, 0.25, 0.5, 0.75, 1].map((marca) => (
          <g key={marca}>
            <line
              x1={MARGEM.esquerda}
              x2={largura - MARGEM.direita}
              y1={y(marca)}
              y2={y(marca)}
              stroke="var(--border)"
              strokeWidth={marca === 0 ? 1.5 : 1}
            />
            <text
              x={MARGEM.esquerda - 8}
              y={y(marca)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={12}
              fill="var(--muted-foreground)"
              className="tabular-nums"
            >
              {marca.toLocaleString('pt-BR')}
            </text>
          </g>
        ))}

        {marcasX.map((dia) => (
          <text
            key={dia}
            x={x(dia)}
            y={ALTURA - 14}
            textAnchor={ancora(dia)}
            fontSize={12}
            fill="var(--muted-foreground)"
            className="tabular-nums"
          >
            {dia === 0 ? 'Início' : `${dia} d`}
          </text>
        ))}

        {anterior && (
          <g>
            <path
              d={caminho(anterior)}
              fill="none"
              stroke="var(--muted-foreground)"
              strokeWidth={2}
              strokeDasharray="6 4"
              strokeLinejoin="round"
            />
            {imagensSemNuvem(anterior).map((o, i) => {
              const cx = x(diasDesdeOInicio(anterior.start, o.date))
              const cy = y(o[indice])
              return (
                <path
                  key={`${o.date}-${i}`}
                  d={`M${cx} ${cy - 3.5} L${cx + 3.5} ${cy} L${cx} ${cy + 3.5} L${cx - 3.5} ${cy} Z`}
                  fill="var(--muted-foreground)"
                >
                  <title>{`Safra anterior, ${dica(o)}`}</title>
                </path>
              )
            })}
          </g>
        )}

        <path
          d={caminho(atual)}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {atual.observations.map((o, i) => {
          const cx = x(diasDesdeOInicio(atual.start, o.date))
          const cy = y(o[indice])
          return o.quality === 'CLEAR' ? (
            <circle key={`${o.date}-${i}`} cx={cx} cy={cy} r={4} fill="var(--primary)">
              <title>{dica(o)}</title>
            </circle>
          ) : (
            <circle
              key={`${o.date}-${i}`}
              cx={cx}
              cy={cy}
              r={4}
              fill="var(--card)"
              stroke="var(--foreground)"
              strokeWidth={1.5}
            >
              <title>{dica(o)}</title>
            </circle>
          )
        })}
      </svg>
    </div>
  )
}
