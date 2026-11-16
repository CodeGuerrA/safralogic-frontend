import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CloudOff, MapPin, MapPinned, Satellite, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { buscarVigorDoTalhao } from '@/api/recursos'
import type { Fazenda, ImagemVigor, PeriodoVigor, Talhao } from '@/api/tipos'
import { Aviso } from '@/components/Aviso'
import { Dado } from '@/components/ResumoDaFicha'
import { EstadoErro } from '@/components/EstadoErro'
import { Secao } from '@/components/Secao'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarData, plural } from '@/lib/formatadores'
import { PontoDoTalhaoDialog } from './PontoDoTalhaoDialog'
import { GraficoVigor } from './vigor/GraficoVigor'
import { frase, imagensSemNuvem, type IndiceVigor } from './vigor/resumoDoVigor'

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
}

/**
 * Vigor da lavoura (NDVI e EVI) lido do satélite no ponto do talhão, da safra atual contra a
 * anterior. O gráfico responde a uma pergunta ("a lavoura caiu?"), dita na frase em cima.
 * Sem ponto do talhão nem pergunta ao servidor: pede para marcar no mapa.
 */
export function PainelVigor({ talhao, fazenda }: PainelVigorProps) {
  const [indice, setIndice] = useState<IndiceVigor>('ndvi')
  const [pontoAberto, setPontoAberto] = useState(false)
  const temPonto = talhao.latitude != null && talhao.longitude != null

  const vigor = useQuery({
    queryKey: ['vigor', talhao.id],
    queryFn: () => buscarVigorDoTalhao(talhao.id),
    enabled: temPonto,
    staleTime: 5 * 60_000,
    // Servidor devolve a série aos poucos na primeira vez (as imagens vão para o cache).
    refetchInterval: (consulta) =>
      consulta.state.data?.current?.partial &&
      consulta.state.dataUpdateCount < MAXIMO_DE_NOVAS_CONSULTAS
        ? INTERVALO_DE_NOVA_CONSULTA_MS
        : false,
  })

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
        <Secao titulo={TITULO}>
          <Aviso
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
        aoTentarDeNovo={() => void vigor.refetch()}
      />
    )
  } else if (vigor.data.availability === 'DISABLED') {
    corpo = (
      <Aviso
        icone={Satellite}
        titulo="O vigor da lavoura está desligado"
        texto="Esta função foi desligada neste ambiente. Peça ao administrador do sistema para ligá-la."
      />
    )
  } else if (vigor.data.availability === 'UNAVAILABLE' || !vigor.data.current) {
    corpo = (
      <EstadoErro
        titulo="O satélite não respondeu agora"
        erro={undefined}
        aoTentarDeNovo={() => void vigor.refetch()}
      />
    )
  } else if (vigor.data.current.observations.length === 0) {
    corpo = (
      <Aviso
        icone={CloudOff}
        titulo="Nenhuma imagem de satélite neste período"
        texto={`Não há imagens do satélite sobre o ponto do talhão entre ${formatarData(vigor.data.current.start)} e ${formatarData(vigor.data.current.end)}.`}
      />
    )
  } else {
    corpo = (
      <ConteudoDoVigor
        atual={vigor.data.current}
        anterior={vigor.data.previous}
        fonte={vigor.data.source}
        indice={indice}
        aoMudarIndice={setIndice}
      />
    )
  }

  return (
    <>
      <Secao titulo={TITULO} acao={vigor.data?.availability === 'AVAILABLE' ? editarPonto : undefined}>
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
  readonly indice: IndiceVigor
  readonly aoMudarIndice: (indice: IndiceVigor) => void
}

function ConteudoDoVigor({ atual, anterior, fonte, indice, aoMudarIndice }: ConteudoProps) {
  const { titulo, comparacao } = frase(atual, anterior, indice)
  const claras = imagensSemNuvem(atual)
  const ultimaClara = claras[claras.length - 1]
  const nome = indice.toUpperCase()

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

      <GraficoVigor atual={atual} anterior={anterior} indice={indice} titulo={titulo} resumo={resumo} />

      <ul className="text-meta text-muted-foreground flex flex-wrap gap-x-5 gap-y-1">
        <li className="flex items-center gap-2">
          <svg width="28" height="10" aria-hidden>
            <line x1="0" x2="28" y1="5" y2="5" stroke="var(--primary)" strokeWidth="2.5" />
            <circle cx="14" cy="5" r="4" fill="var(--primary)" />
          </svg>
          Safra atual, {atual.label}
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
            Safra anterior, {anterior.label}
          </li>
        )}
        <li className="flex items-center gap-2">
          <svg width="10" height="10" aria-hidden>
            <circle cx="5" cy="5" r="4" fill="var(--card)" stroke="var(--foreground)" strokeWidth="1.5" />
          </svg>
          Com nuvem ou sombra, fora da leitura
        </li>
      </ul>

      {atual.partial && (
        <p role="status" className="text-meta text-muted-foreground">
          Lendo as imagens do satélite: {atual.scenesRead} de {atual.scenesTotal}. O gráfico
          completa sozinho.
        </p>
      )}

      <dl className="divide-border divide-y">
        <Dado rotulo="Fonte">
          {fonte.name}, pixel de {fonte.resolutionMeters} m no ponto do talhão
        </Dado>
        <Dado rotulo="Imagens">
          {atual.observations.length} no período, {claras.length} sem nuvem
        </Dado>
        <Dado rotulo="Última sem nuvem">
          {ultimaClara ? `${formatarData(ultimaClara.date)}, ${nome} ${decimal(ultimaClara[indice])}` : '—'}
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

function TabelaDoVigor({
  atual,
  anterior,
}: {
  readonly atual: PeriodoVigor
  readonly anterior: PeriodoVigor | null
}) {
  const grupos = [
    { periodo: atual, rotulo: 'Safra atual' },
    ...(anterior ? [{ periodo: anterior, rotulo: 'Safra anterior' }] : []),
  ]
  return (
    <div className="max-h-80 overflow-auto px-3 pb-3">
      <table className="text-corpo w-full tabular-nums">
        <caption className="sr-only">Valores de NDVI e EVI de cada imagem de satélite</caption>
        <thead>
          <tr className="text-meta text-muted-foreground text-left">
            <th scope="col" className="py-2 pr-3 font-medium">Safra</th>
            <th scope="col" className="py-2 pr-3 font-medium">Data</th>
            <th scope="col" className="py-2 pr-3 font-medium">NDVI</th>
            <th scope="col" className="py-2 pr-3 font-medium">EVI</th>
            <th scope="col" className="py-2 font-medium">Situação</th>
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
                <td className="py-1.5">{SITUACAO[o.quality]}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  )
}
