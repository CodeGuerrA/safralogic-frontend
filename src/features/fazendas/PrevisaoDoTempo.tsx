import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CloudOff, RotateCw } from 'lucide-react'
import { buscarPrevisaoDaFazenda } from '@/api/recursos'
import type { DiaPrevisao, PrevisaoFazenda } from '@/api/tipos'
import { formatarDiaCurto, formatarHora, formatarMedida } from '@/lib/formatadores'
import { Aviso } from '@/components/Aviso'
import { AtribuicaoOpenMeteo } from '@/components/AtribuicaoOpenMeteo'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'

/** A partir do 8º dia a previsão perde precisão (o provedor cobre 16 dias). */
const PRIMEIRO_DIA_MENOS_CONFIAVEL = 7

const CABECALHOS = ['Dia', 'Chuva', 'Mín./Máx.', 'Vento', 'Umidade'] as const

/** Medida com unidade; sem dado vira traço que o leitor de tela lê como "sem dado". */
function Medida({
  valor,
  unidade = '',
}: {
  readonly valor: number | null
  readonly unidade?: string
}) {
  if (valor === null) {
    return (
      <span role="img" aria-label="sem dado">
        —
      </span>
    )
  }
  return (
    <>
      {formatarMedida(valor)}
      {unidade}
    </>
  )
}

/** Célula: no computador o título fica no cabeçalho; no celular cada valor leva o seu rótulo. */
function Celula({
  rotulo,
  children,
}: {
  readonly rotulo: string
  readonly children: ReactNode
}) {
  return (
    <td
      role="cell"
      className="px-4 py-2.5 align-middle max-md:flex max-md:items-baseline max-md:justify-between max-md:gap-3 max-md:px-0 max-md:py-1"
    >
      <span className="text-meta text-muted-foreground md:hidden">{rotulo}</span>
      <span className="tabular-nums">{children}</span>
    </td>
  )
}

function Linha({ dia }: { readonly dia: DiaPrevisao }) {
  return (
    <tr role="row" className="max-md:block max-md:px-4 max-md:py-3">
      <th
        role="rowheader"
        scope="row"
        className="text-corpo px-4 py-2.5 text-left align-middle font-medium whitespace-nowrap max-md:block max-md:px-0 max-md:py-1"
      >
        {formatarDiaCurto(dia.date)}
      </th>
      <Celula rotulo="Chuva">
        <Medida valor={dia.precipitationMm} unidade=" mm" />
        {', '}
        <Medida valor={dia.precipitationProbabilityPercent} unidade="%" />
      </Celula>
      <Celula rotulo="Mín./Máx.">
        <Medida valor={dia.minTemperatureCelsius} />
        {' / '}
        <Medida valor={dia.maxTemperatureCelsius} />
        {' °C'}
      </Celula>
      <Celula rotulo="Vento">
        <Medida valor={dia.windSpeedKmh} unidade=" km/h" />
      </Celula>
      <Celula rotulo="Umidade">
        <Medida valor={dia.humidityPercent} unidade="%" />
      </Celula>
    </tr>
  )
}

function TabelaDaPrevisao({ dias }: { readonly dias: readonly DiaPrevisao[] }) {
  const confiaveis = dias.slice(0, PRIMEIRO_DIA_MENOS_CONFIAVEL)
  const menosConfiaveis = dias.slice(PRIMEIRO_DIA_MENOS_CONFIAVEL)
  return (
    <table
      role="table"
      aria-label="Previsão do tempo, dia a dia"
      className="text-corpo w-full max-md:block"
    >
      <thead role="rowgroup" className="max-md:hidden">
        <tr role="row" className="border-border border-b">
          {CABECALHOS.map((titulo) => (
            <th
              role="columnheader"
              key={titulo}
              scope="col"
              className="text-meta text-muted-foreground h-11 px-4 text-left align-middle font-medium"
            >
              {titulo}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="divide-border divide-y max-md:block">
        {confiaveis.map((dia) => (
          <Linha key={dia.date} dia={dia} />
        ))}
      </tbody>
      {menosConfiaveis.length > 0 && (
        <tbody role="rowgroup" className="divide-border divide-y max-md:block">
          <tr role="row" className="bg-muted/60 border-border border-y max-md:block">
            <th
              role="columnheader"
              scope="colgroup"
              colSpan={CABECALHOS.length}
              className="text-meta px-4 py-2.5 text-left font-medium max-md:block"
            >
              Dias 8 a 16: menos confiável
            </th>
          </tr>
          {menosConfiaveis.map((dia) => (
            <Linha key={dia.date} dia={dia} />
          ))}
        </tbody>
      )}
    </table>
  )
}

function Esqueleto() {
  return (
    <div
      className="space-y-3 p-4 sm:p-6"
      aria-label="Carregando a previsão"
      role="status"
    >
      {['a', 'b', 'c', 'd', 'e'].map((chave) => (
        <Skeleton key={chave} className="h-6 w-full" />
      ))}
    </div>
  )
}

function Conteudo({
  previsao,
  tentarDeNovo,
}: {
  readonly previsao: PrevisaoFazenda
  readonly tentarDeNovo: ReactNode
}) {
  if (previsao.days.length === 0) {
    return (
      <Aviso
        icone={CloudOff}
        titulo="Sem dias de previsão para esta fazenda"
        texto="O provedor não devolveu nenhum dia agora."
        acao={tentarDeNovo}
      />
    )
  }
  return <TabelaDaPrevisao dias={previsao.days} />
}

/**
 * Previsão de 16 dias da fazenda, em tabela compacta (um dia por linha). A atribuição
 * ao Open-Meteo é exigência da licença CC BY 4.0 e fica sempre no pé da caixa.
 */
export function PrevisaoDoTempo({ fazendaId }: { readonly fazendaId: number }) {
  const previsao = useQuery({
    queryKey: ['previsao', fazendaId],
    queryFn: () => buscarPrevisaoDaFazenda(fazendaId),
    staleTime: 10 * 60_000,
  })
  const dados = previsao.data
  const disponivel = dados?.availability === 'AVAILABLE'
  const tentarDeNovo = (
    <Button
      variant="secondary"
      className="max-lg:h-11"
      onClick={() => void previsao.refetch()}
      disabled={previsao.isFetching}
    >
      <RotateCw aria-hidden />
      Tentar de novo
    </Button>
  )

  let corpo: ReactNode
  if (previsao.isPending) {
    corpo = <Esqueleto />
  } else if (previsao.isError) {
    corpo = (
      <Aviso
        icone={CloudOff}
        titulo="Não deu para carregar a previsão"
        texto="O servidor não respondeu. Tente de novo em instantes."
        acao={tentarDeNovo}
      />
    )
  } else if (!disponivel) {
    corpo = (
      <Aviso
        icone={CloudOff}
        titulo="Previsão indisponível"
        texto={dados?.reason ?? 'O provedor de previsão não respondeu.'}
        acao={tentarDeNovo}
      />
    )
  } else {
    corpo = <Conteudo previsao={dados} tentarDeNovo={tentarDeNovo} />
  }

  return (
    <Superficie>
      <SuperficieTitulo
        titulo="Previsão do tempo"
        acoes={
          disponivel && (
            <p className="text-meta text-muted-foreground">
              Atualizado às {formatarHora(dados.fetchedAt)}
            </p>
          )
        }
      />
      {corpo}
      <AtribuicaoOpenMeteo className="border-border border-t px-4 py-3 sm:px-6" />
    </Superficie>
  )
}
