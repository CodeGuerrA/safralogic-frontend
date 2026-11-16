import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CloudOff, MapPin, MapPinned, Satellite, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import type {
  AreaLidaVigor,
  Ciclo,
  Fazenda,
  ImagemVigor,
  PeriodoVigor,
  SerieVigor,
  Talhao,
} from '@/api/tipos'
import { Aviso } from '@/components/Aviso'
import { Dado } from '@/components/ResumoDaFicha'
import { EstadoErro } from '@/components/EstadoErro'
import { Secao } from '@/components/Secao'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarData, plural } from '@/lib/formatadores'
import { chavesDoVigor, vigorDoTalhaoOptions } from './data/vigor'
import { PontoDoTalhaoDialog } from './PontoDoTalhaoDialog'
import { periodoDaSafra } from './safras'
import { GraficoVigor } from './vigor/GraficoVigor'
import { frase, imagensSemNuvem, umaPorData, type IndiceVigor } from './vigor/resumoDoVigor'

/* Leaflet só desce quando há quadrado para mostrar. */
const AreaLidaNoMapa = lazy(() => import('./vigor/AreaLidaNoMapa'))

const TITULO = 'Vigor da lavoura (NDVI)'
/** Depois de tantas respostas parciais o servidor desistiu de completar: para de perguntar. */
const MAXIMO_DE_NOVAS_CONSULTAS = 8
const INTERVALO_DE_NOVA_CONSULTA_MS = 6_000

const decimal = (valor: number) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const SITUACAO: Record<ImagemVigor['quality'], string> = {
  CLEAR: 'Sem nuvem',
  CLOUDY: 'Nuvem ou sombra',
  UNRELIABLE: 'Dado duvidoso',
}

interface PainelVigorProps {
  readonly talhao: Talhao
  readonly fazenda?: Fazenda
  /** Safra escolhida na ficha: o período do gráfico é o dela. Sem ela, o servidor escolhe. */
  readonly safra?: Ciclo | null
  /** A safra que veio antes da escolhida: é a linha de comparação. */
  readonly safraAnterior?: Ciclo | null
}

/**
 * Vigor da lavoura (NDVI e EVI) lido do satélite num quadrado em volta do ponto do talhão, da safra atual contra a
 * anterior. O gráfico responde a uma pergunta ("a lavoura caiu?"), dita na frase em cima.
 * Sem ponto do talhão nem pergunta ao servidor: pede para marcar no mapa.
 */
export function PainelVigor({
  talhao,
  fazenda,
  safra = null,
  safraAnterior = null,
}: PainelVigorProps) {
  const [indice, setIndice] = useState<IndiceVigor>('ndvi')
  const [pontoAberto, setPontoAberto] = useState(false)
  const temPonto = talhao.latitude != null && talhao.longitude != null
  // Perguntas feitas desde a última vez que o contador zerou (novo ponto ou "Tentar de novo").
  const [baseDeConsultas, setBaseDeConsultas] = useState(0)

  const queryClient = useQueryClient()
  const periodo = safra ? periodoDaSafra(safra) : undefined
  const chaveDoVigor = chavesDoVigor.serie(talhao.id, periodo)
  const vigorDaSafra = useQuery({
    ...vigorDoTalhaoOptions(talhao.id, periodo),
    enabled: temPonto,
    // Servidor devolve a série aos poucos na primeira vez (as imagens vão para o cache).
    refetchInterval: (consulta) =>
      consulta.state.data?.current?.partial &&
      consulta.state.dataUpdateCount - baseDeConsultas < MAXIMO_DE_NOVAS_CONSULTAS
        ? INTERVALO_DE_NOVA_CONSULTA_MS
        : false,
  })

  // Safra escolhida: a linha de comparação é a safra anterior (o servidor, com período
  // pedido, compararia com o mesmo intervalo do ano passado, que não é a safra).
  const periodoAnterior = safra && safraAnterior ? periodoDaSafra(safraAnterior) : undefined
  const vigorAnterior = useQuery({
    ...vigorDoTalhaoOptions(talhao.id, periodoAnterior),
    enabled: temPonto && !!periodoAnterior,
  })

  const vigor = useMemo(() => {
    const base = vigorDaSafra.data
    if (!safra || !base) return vigorDaSafra
    const composta: SerieVigor = {
      ...base,
      current: base.current ? { ...base.current, label: safra.name } : null,
      previous:
        safraAnterior && vigorAnterior.data?.current
          ? { ...vigorAnterior.data.current, label: safraAnterior.name }
          : null,
    }
    return { ...vigorDaSafra, data: composta }
  }, [vigorDaSafra, vigorAnterior.data, safra, safraAnterior])

  const consultasFeitas = () => queryClient.getQueryState(chaveDoVigor)?.dataUpdateCount ?? 0

  // Ponto novo ou outra safra: o servidor lê tudo de novo, e a contagem recomeça.
  useEffect(() => {
    setBaseDeConsultas(consultasFeitas())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talhao.latitude, talhao.longitude, periodo?.from, periodo?.to])

  const desistiu =
    vigor.data?.current?.partial === true &&
    consultasFeitas() - baseDeConsultas >= MAXIMO_DE_NOVAS_CONSULTAS

  const atual = vigor.data?.current ? umaPorData(vigor.data.current) : null
  const anterior = vigor.data?.previous ? umaPorData(vigor.data.previous) : null

  const dialogo = (
    <PontoDoTalhaoDialog
      aberto={pontoAberto}
      aoMudarAberto={setPontoAberto}
      talhao={talhao}
      fazenda={fazenda}
      aoSalvar={() => toast.success('Ponto do talhão salvo', { description: talhao.name })}
    />
  )

  const marcarPonto = (
    <Button onClick={() => setPontoAberto(true)}>
      <MapPin aria-hidden />
      Marcar ponto no mapa
    </Button>
  )

  if (!temPonto || vigor.data?.availability === 'NO_LOCATION') {
    return (
      <>
        <Secao titulo={TITULO} tituloOculto>
          <Aviso
            nivelDoTitulo="h3"
            icone={MapPinned}
            titulo="Marque o ponto do talhão no mapa"
            texto="O vigor da lavoura vem do satélite e é lido no ponto que você marcar. Escolha um ponto dentro do talhão."
            acao={marcarPonto}
          />
        </Secao>
        {dialogo}
      </>
    )
  }

  const editarPonto = {
    rotulo: 'Editar ponto do talhão',
    icone: Pencil,
    aoClicar: () => setPontoAberto(true),
  }

  let corpo
  if (vigor.isPending) {
    corpo = (
      <div aria-busy="true" aria-label="Carregando o vigor da lavoura" className="space-y-3">
        <Skeleton className="rounded-controle h-6 w-2/3" />
        <Skeleton className="rounded-controle h-64 w-full" />
      </div>
    )
  } else if (vigor.isError) {
    corpo = (
      <EstadoErro
        titulo="Não deu para carregar o vigor da lavoura"
        erro={vigor.error}
        aoTentarDeNovo={() => void vigorDaSafra.refetch()}
      />
    )
  } else if (vigor.data.availability === 'DISABLED') {
    corpo = (
      <Aviso
        nivelDoTitulo="h3"
        icone={Satellite}
        titulo="O vigor da lavoura está desligado"
        texto="Esta função foi desligada neste ambiente. Peça ao administrador do sistema para ligá-la."
      />
    )
  } else if (vigor.data.availability === 'UNAVAILABLE' || !atual) {
    corpo = (
      <EstadoErro
        titulo="O satélite não respondeu agora"
        erro={undefined}
        aoTentarDeNovo={() => void vigorDaSafra.refetch()}
      />
    )
  } else if (atual.partial && atual.observations.length === 0) {
    // Ainda lendo as primeiras imagens: nunca mostrar "sem imagem" antes da hora.
    corpo = desistiu ? (
      <Aviso
        nivelDoTitulo="h3"
        icone={CloudOff}
        titulo="Algumas imagens não puderam ser lidas"
        texto="O satélite não entregou as imagens deste período. Tente de novo em alguns minutos."
        acao={
          <Button
            variant="secondary"
            onClick={() => {
              setBaseDeConsultas(consultasFeitas())
              void vigorDaSafra.refetch()
            }}
          >
            Tentar de novo
          </Button>
        }
      />
    ) : (
      <div role="status" aria-busy="true" className="space-y-3">
        <p className="text-corpo text-muted-foreground">
          Lendo as imagens do satélite: {atual.scenesRead} de {atual.scenesTotal}.
        </p>
        <Skeleton className="rounded-controle h-64 w-full" />
      </div>
    )
  } else if (atual.observations.length === 0) {
    corpo = (
      <Aviso
        nivelDoTitulo="h3"
        icone={CloudOff}
        titulo="Nenhuma imagem de satélite neste período"
        texto={`Não há imagens do satélite sobre o ponto do talhão entre ${formatarData(atual.start)} e ${formatarData(atual.end)}.`}
      />
    )
  } else {
    corpo = (
      <ConteudoDoVigor
        atual={atual}
        anterior={anterior}
        fonte={vigor.data.source}
        area={vigor.data.readingArea}
        ponto={{ latitude: talhao.latitude ?? 0, longitude: talhao.longitude ?? 0 }}
        indice={indice}
        aoMudarIndice={setIndice}
        desistiu={desistiu}
        aoTentarDeNovo={() => {
          setBaseDeConsultas(consultasFeitas())
          void vigorDaSafra.refetch()
        }}
      />
    )
  }

  return (
    <>
      <Secao
        titulo={TITULO}
        tituloOculto
        acao={vigor.isPending || vigor.data?.availability === 'DISABLED' ? undefined : editarPonto}
      >
        {corpo}
      </Secao>
      {dialogo}
    </>
  )
}

interface ConteudoProps {
  readonly atual: PeriodoVigor
  readonly anterior: PeriodoVigor | null
  readonly fonte: { name: string; resolutionMeters: number }
  /** O quadrado lido; nulo só se o servidor não mandou (resposta antiga). */
  readonly area: AreaLidaVigor | null
  readonly ponto: { latitude: number; longitude: number }
  readonly indice: IndiceVigor
  readonly aoMudarIndice: (indice: IndiceVigor) => void
  readonly desistiu: boolean
  readonly aoTentarDeNovo: () => void
}

function ConteudoDoVigor({
  atual,
  anterior,
  fonte,
  area,
  ponto,
  indice,
  aoMudarIndice,
  desistiu,
  aoTentarDeNovo,
}: ConteudoProps) {
  const { titulo, comparacao } = frase(atual, anterior, indice)
  const claras = imagensSemNuvem(atual)
  const ultimaClara = claras[claras.length - 1]
  const nome = indice.toUpperCase()
  // Derivado do dado em cache, sem estado: os pixels da imagem mais recente que entrou na leitura.
  const pixels = (ultimaClara ?? atual.observations[atual.observations.length - 1])?.pixels

  const resumo =
    `${titulo}. ${comparacao ? `${comparacao}. ` : ''}` +
    `${atual.observations.length} ${plural(atual.observations.length, 'imagem', 'imagens')} no período, ` +
    `${claras.length} sem nuvem.`

  return (
    <div className="space-y-4">
      <div aria-live="polite">
        <p className="text-destaque font-semibold">{titulo}</p>
        {comparacao && <p className="text-corpo text-muted-foreground">{comparacao}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Índice mostrado">
        {(['ndvi', 'evi'] as const).map((opcao) => (
          <Button
            key={opcao}
            size="sm"
            className="max-lg:h-11"
            variant={indice === opcao ? 'primary' : 'secondary'}
            aria-pressed={indice === opcao}
            onClick={() => aoMudarIndice(opcao)}
          >
            {opcao.toUpperCase()}
          </Button>
        ))}
      </div>

      <GraficoVigor
        atual={atual}
        anterior={anterior}
        indice={indice}
        titulo={titulo}
        resumo={resumo}
      />

      <ul className="text-meta text-muted-foreground flex flex-wrap gap-x-5 gap-y-1">
        <li className="flex items-center gap-2">
          <svg width="28" height="10" aria-hidden>
            <line x1="0" x2="28" y1="5" y2="5" stroke="var(--primary)" strokeWidth="2.5" />
            <circle cx="14" cy="5" r="4" fill="var(--primary)" />
          </svg>
          Atual, {atual.label}
        </li>
        {anterior && (
          <li className="flex items-center gap-2">
            <svg width="28" height="10" aria-hidden>
              <line
                x1="0"
                x2="28"
                y1="5"
                y2="5"
                stroke="var(--muted-foreground)"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <path d="M14 1.5 L17.5 5 L14 8.5 L10.5 5 Z" fill="var(--muted-foreground)" />
            </svg>
            Anterior, {anterior.label}
          </li>
        )}
        <li className="flex items-center gap-2">
          <svg width="10" height="10" aria-hidden>
            <circle
              cx="5"
              cy="5"
              r="4"
              fill="var(--card)"
              stroke="var(--foreground)"
              strokeWidth="1.5"
            />
          </svg>
          Com nuvem ou sombra, fora da leitura
        </li>
      </ul>

      {area && (
        <div className="space-y-1">
          <div
            className="border-border rounded-controle h-52 w-full overflow-hidden border sm:h-72"
            role="group"
            aria-label={`Mapa do quadrado de ${Math.round(area.sideMeters)} m que o satélite leu em volta do ponto do talhão.`}
          >
            <Suspense fallback={<Skeleton className="h-full w-full" />}>
              <AreaLidaNoMapa area={area} latitude={ponto.latitude} longitude={ponto.longitude} />
            </Suspense>
          </div>
          <p className="text-meta text-muted-foreground">
            Mapa:{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="text-primary inline-flex items-center underline max-lg:min-h-11"
            >
              © OpenStreetMap
            </a>
          </p>
        </div>
      )}

      {atual.partial && !desistiu && (
        <p role="status" className="text-meta text-muted-foreground">
          Lendo as imagens do satélite: {atual.scenesRead} de {atual.scenesTotal}. O gráfico
          completa sozinho.
        </p>
      )}
      {atual.partial && desistiu && (
        <p role="status" className="text-meta text-muted-foreground">
          Algumas imagens não puderam ser lidas.{' '}
          <button
            type="button"
            className="text-primary underline max-lg:min-h-11"
            onClick={aoTentarDeNovo}
          >
            Tentar de novo
          </button>
        </p>
      )}

      <dl className="divide-border divide-y">
        <Dado rotulo="Fonte">{descricaoDaFonte(fonte, area, pixels)}</Dado>
        <Dado rotulo="Imagens">
          {atual.observations.length} no período, {claras.length} sem nuvem
        </Dado>
        <Dado rotulo="Última sem nuvem">
          {ultimaClara
            ? `${formatarData(ultimaClara.date)}, ${nome} ${decimal(ultimaClara[indice])}`
            : '—'}
        </Dado>
      </dl>

      <p className="text-meta text-muted-foreground">
        O NDVI vai de 0 a 1: perto de 0 é solo descoberto, acima de 0,6 é folhagem densa, e a soja
        no auge costuma passar de 0,8. O EVI é parecido, mas não satura em lavoura muito densa.
      </p>

      <details className="rounded-controle border">
        <summary className="text-corpo flex min-h-11 cursor-pointer items-center px-3 font-medium">
          Ver os valores em tabela
        </summary>
        <TabelaDoVigor atual={atual} anterior={anterior} />
      </details>
    </div>
  )
}

/** "Sentinel-2 L2A, média de 25 pixels de 10 m num quadrado de 50 m em volta do ponto". */
function descricaoDaFonte(
  fonte: { name: string; resolutionMeters: number },
  area: AreaLidaVigor | null,
  pixels: number | undefined,
) {
  if (!area) return `${fonte.name}, pixels de ${fonte.resolutionMeters} m`
  const media = pixels
    ? `média de ${pixels} ${plural(pixels, 'pixel', 'pixels')} de ${fonte.resolutionMeters} m`
    : `pixels de ${fonte.resolutionMeters} m`
  return `${fonte.name}, ${media} num quadrado de ${Math.round(area.sideMeters)} m em volta do ponto`
}

function TabelaDoVigor({
  atual,
  anterior,
}: {
  readonly atual: PeriodoVigor
  readonly anterior: PeriodoVigor | null
}) {
  const grupos = [
    { periodo: atual, rotulo: 'Atual' },
    ...(anterior ? [{ periodo: anterior, rotulo: 'Anterior' }] : []),
  ]
  return (
    <div className="max-h-80 overflow-auto px-3 pb-3">
      <table className="text-corpo w-full tabular-nums">
        <caption className="sr-only">Valores de NDVI e EVI de cada imagem de satélite</caption>
        <thead>
          <tr className="text-meta text-muted-foreground text-left">
            <th scope="col" className="py-2 pr-3 font-medium">
              Período
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Data
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              NDVI
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              EVI
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Pixels
            </th>
            <th scope="col" className="py-2 font-medium">
              Situação
            </th>
          </tr>
        </thead>
        <tbody>
          {grupos.flatMap(({ periodo, rotulo }) =>
            periodo.observations.map((o, i) => (
              <tr key={`${rotulo}-${o.date}-${i}`} className="border-t">
                <td className="py-1.5 pr-3">{rotulo}</td>
                <td className="py-1.5 pr-3">{formatarData(o.date)}</td>
                <td className="py-1.5 pr-3">{decimal(o.ndvi)}</td>
                <td className="py-1.5 pr-3">{decimal(o.evi)}</td>
                <td className="py-1.5 pr-3">{o.pixels}</td>
                <td className="py-1.5">{SITUACAO[o.quality]}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  )
}
