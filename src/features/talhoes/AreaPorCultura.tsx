import { useMemo } from 'react'
import { Bar, BarChart, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Sprout } from 'lucide-react'
import type { Talhao } from '@/api/tipos'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarArea } from '@/lib/formatadores'
import { agruparPorCultura, SEM_CULTURA } from './agrupamento'

interface AreaPorCulturaProps {
  readonly talhoes: Talhao[] | undefined
  readonly carregando: boolean
}

/*
 * Hex literal e não var(--primary): o Recharts joga o valor no atributo `fill`
 * do SVG, que não resolve variável CSS nem color-mix(). Mantidos iguais aos
 * tokens --primary e --op-outro.
 */
const COR_BARRA = '#047857'
const COR_SEM_CULTURA = '#64748b'
const COR_TEXTO = '#64748b'
const COR_REALCE = '#f1f5f9' /* --muted */

/**
 * Área plantada por cultura.
 *
 * Barra horizontal e UMA cor, não uma cor por cultura. O trabalho do leitor
 * aqui é comparar magnitude, e quem codifica magnitude é o COMPRIMENTO da
 * barra. Dar um matiz a cada cultura trataria as barras como séries distintas
 * — a cor passaria a codificar posição na lista em vez de informação, e
 * repintaria tudo sempre que a ordenação mudasse.
 *
 * Horizontal porque os nomes das culturas são longos e ficam legíveis à
 * esquerda; em colunas verticais eles giram ou truncam.
 */
export function AreaPorCultura({ talhoes, carregando }: AreaPorCulturaProps) {
  const dados = useMemo(() => agruparPorCultura(talhoes), [talhoes])

  if (carregando) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (dados.length === 0) {
    return (
      <div className="py-10 text-center">
        <Sprout className="text-muted-foreground mx-auto size-8 opacity-40" aria-hidden />
        <p className="text-muted-foreground mt-3 text-sm">
          Cadastre talhões para ver a distribuição de área por cultura.
        </p>
      </div>
    )
  }

  const total = dados.reduce((s, d) => s + d.area, 0)
  const maior = dados[0]?.area ?? 0

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {dados.length} cultura{dados.length === 1 ? '' : 's'}
        </p>
        <p className="text-sm font-semibold tabular-nums">{formatarArea(total)}</p>
      </div>

      <ResponsiveContainer width="100%" height={Math.max(160, dados.length * 44)}>
        <BarChart
          data={dados}
          layout="vertical"
          margin={{ top: 0, right: 64, bottom: 0, left: 0 }}
          barCategoryGap={6}
        >
          <XAxis type="number" hide domain={[0, maior * 1.15]} />
          <YAxis
            type="category"
            dataKey="cultura"
            width={96}
            tickLine={false}
            axisLine={false}
            tick={{ fill: COR_TEXTO, fontSize: 13 }}
          />
          <Tooltip
            cursor={{ fill: COR_REALCE }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const item = payload[0]?.payload as { cultura: string; area: number }
              const fatia = total > 0 ? Math.round((item.area / total) * 100) : 0
              return (
                <div className="border-border bg-popover rounded-lg border px-3 py-2 shadow-lg">
                  <p className="text-sm font-medium">{item.cultura}</p>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {formatarArea(item.area)} · {fatia}% do total
                  </p>
                </div>
              )
            }}
          />
          <Bar
            dataKey="area"
            radius={[0, 4, 4, 0]}
            /*
             * Sem animação de entrada. Duas razões: o gráfico é referência de
             * consulta num sistema de uso diário, e barra que cresce a cada
             * render vira ruído; e a animação do Recharts parte de zero via
             * requestAnimationFrame — onde o rAF não roda, as barras
             * simplesmente nunca aparecem.
             */
            isAnimationActive={false}
            /* O Recharts 3 tipa o formatter como ReactNode → ReactNode. */
            label={{
              position: 'right',
              formatter: (v: unknown) => formatarArea(Number(v)),
              fill: COR_TEXTO,
              fontSize: 12,
            }}
            /*
             * Uma cor só para todas as culturas, exceto "sem cultura" — o Cell
             * por barra é depreciado no Recharts, shape é a via atual pra
             * customizar o fill por item mantendo o resto do desenho padrão.
             */
            shape={(props) => {
              const payload = props.payload as { cultura: string } | undefined
              const fill = payload?.cultura === SEM_CULTURA ? COR_SEM_CULTURA : COR_BARRA
              return <Rectangle {...props} fill={fill} />
            }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
