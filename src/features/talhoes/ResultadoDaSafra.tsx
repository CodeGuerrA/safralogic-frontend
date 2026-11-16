import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CircleAlert } from 'lucide-react'
import type { Ciclo, ResultadoDaSafra as ResultadoDaSafraTipo } from '@/api/tipos'
import { Dado } from '@/components/ResumoDaFicha'
import { EstadoErro } from '@/components/EstadoErro'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarArea, formatarCasas, formatarMoeda } from '@/lib/formatadores'
import { resultadoDaSafraQuery } from './data/resultadoDaSafra'
import { InformarCustoDialog } from './InformarCustoDialog'
import { PrecoEsperadoDialog } from './PrecoEsperadoDialog'
import { pendenciasDoResultado, type Pendencia } from './pendenciasDoResultado'

/** Número que veio de verdade; qualquer outra coisa (null, ausente) é "sem valor". */
const valorDe = (v: unknown): number | null => (typeof v === 'number' ? v : null)

/**
 * Valor calculado, ou um traço com o texto "não calculado" para quem usa leitor de tela.
 * O motivo e a ação ficam no bloco "Falta para fechar a conta", uma vez só.
 */
function Valor({
  numero,
  formatar,
}: {
  readonly numero: unknown
  readonly formatar: (n: number) => string
}) {
  const n = valorDe(numero)
  if (n === null)
    return (
      <span className="text-muted-foreground font-normal">
        <span aria-hidden>—</span>
        <span className="sr-only">não calculado</span>
      </span>
    )
  return <>{formatar(n)}</>
}

const ROTULO_DA_ACAO: Record<Pendencia['chave'], string> = {
  custo: 'Informar custo',
  colheita: 'Lançar colheita',
  preco: 'Informar preço',
  precoEsperado: 'Informar preço esperado',
  area: 'Editar talhão',
}

/** De onde veio o preço do ponto de equilíbrio, dito em texto; vazio quando ele não foi calculado. */
function origemDoEquilibrio(r: ResultadoDaSafraTipo): string | null {
  if (r.breakEvenPriceSource === 'EXPECTED') {
    const preco = valorDe(r.expectedSalePricePerBag)
    return preco === null ? null : `com o preço esperado de ${formatarMoeda(preco)}`
  }
  return r.breakEvenPriceSource === 'HARVEST' ? 'com o preço da colheita' : null
}

interface ResultadoDaSafraProps {
  readonly safra: Ciclo
  /** Só em safra em andamento: a colheita se lança antes de encerrar. */
  readonly aoLancarColheita?: () => void
  /** Abre a edição do talhão, onde se corrige a área. */
  readonly aoEditarTalhao?: () => void
  /** Safra encerrada: o resultado diz o que faltou, sem ação de editar. */
  readonly somenteLeitura?: boolean
}

/**
 * Resultado econômico da safra escolhida, em rótulo e valor, um por linha. Número
 * sem base de cálculo mostra traço (lido como "não calculado"); o motivo e a ação ficam
 * uma vez só, no bloco "Falta para fechar a conta".
 */
export function ResultadoDaSafra({
  safra,
  aoLancarColheita,
  aoEditarTalhao,
  somenteLeitura = false,
}: ResultadoDaSafraProps) {
  const [custoAberto, setCustoAberto] = useState(false)
  const [precoAberto, setPrecoAberto] = useState(false)
  const resultado = useQuery(resultadoDaSafraQuery(safra.id))
  const r = resultado.data
  const pendencias = r ? pendenciasDoResultado(r) : []
  const origemDoPreco = r ? origemDoEquilibrio(r) : null
  const precoEsperado = valorDe(r?.expectedSalePricePerBag)
  // Sem preço da colheita, o preço esperado é o que vale; com ele, a linha só diria o que não conta mais.
  const mostraPrecoEsperado =
    precoEsperado !== null && valorDe(r?.salePricePerBag) === null
  // Uma ação de colheita só na tela: com pendência de colheita ou de preço, ela está na linha
  // da pendência; sem pendência, o cabeçalho oferece a correção.
  const temPendenciaDeColheita = pendencias.some((p) => p.acao === 'colheita')

  function agir(p: Pendencia) {
    if (p.acao === 'custos') setCustoAberto(true)
    else if (p.acao === 'colheita') aoLancarColheita?.()
    else if (p.acao === 'precoEsperado') setPrecoAberto(true)
    else aoEditarTalhao?.()
  }

  return (
    <section aria-label={`Resultado da safra ${safra.name}`} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="text-secao font-semibold">Resultado: {safra.name}</h3>
        {aoLancarColheita && r && !temPendenciaDeColheita && (
          <Button
            variant="secondary"
            size="sm"
            className="max-lg:h-11"
            onClick={aoLancarColheita}
          >
            Corrigir colheita
          </Button>
        )}
      </div>

      {resultado.isError ? (
        <EstadoErro
          titulo="Não deu para calcular o resultado da safra"
          erro={resultado.error}
          aoTentarDeNovo={() => void resultado.refetch()}
        />
      ) : resultado.isPending || !r ? (
        <div
          role="status"
          aria-label="Carregando o resultado da safra"
          className="space-y-3"
        >
          {['a', 'b', 'c', 'd'].map((k) => (
            <Skeleton key={k} className="h-5 w-full max-w-md" />
          ))}
        </div>
      ) : (
        <>
          {pendencias.length > 0 && (
            <div className="border-border space-y-3 border-b pb-4">
              <h4 className="text-corpo font-semibold">Falta para fechar a conta</h4>
              <ul className="space-y-3">
                {pendencias.map((p) => (
                  <li
                    key={p.chave}
                    className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
                  >
                    <CircleAlert
                      className="text-warning-strong mt-0.5 size-4 shrink-0"
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="text-corpo text-warning-strong font-medium">
                        {p.titulo}
                      </p>
                      <p className="text-meta text-muted-foreground">{p.efeito}</p>
                    </div>
                    {!somenteLeitura && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="col-span-2 max-lg:h-11 sm:col-span-1"
                        onClick={() => agir(p)}
                      >
                        {ROTULO_DA_ACAO[p.chave]}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {somenteLeitura && (
                <p className="text-meta text-muted-foreground">
                  Safra encerrada: não dá mais para alterar o que falta.
                </p>
              )}
            </div>
          )}
          <dl className="divide-border divide-y">
            <Dado rotulo="Custo total">
              <Valor numero={r.totalCost} formatar={formatarMoeda} />
            </Dado>
            <Dado rotulo="Área da conta">
              <Valor
                numero={r.areaHectares}
                formatar={(n) =>
                  `${formatarArea(n)} ${safra.harvestedAreaHectares != null ? 'colhidos' : 'do talhão'}`
                }
              />
            </Dado>
            <Dado rotulo="Custo por hectare">
              <Valor
                numero={r.costPerHectare}
                formatar={(n) => `${formatarMoeda(n)}/ha`}
              />
            </Dado>
            <Dado rotulo="Produtividade">
              <Valor
                numero={r.productivityBagsPerHectare}
                formatar={(n) => `${formatarCasas(n, 2)} sc/ha`}
              />
            </Dado>
            <Dado rotulo="Custo por saca">
              <Valor numero={r.costPerBag} formatar={formatarMoeda} />
            </Dado>
            <Dado rotulo="Receita bruta">
              <Valor numero={r.grossRevenue} formatar={formatarMoeda} />
            </Dado>
            <Dado rotulo="Lucro operacional">
              <Valor numero={r.operationalProfit} formatar={formatarMoeda} />
            </Dado>
            <Dado rotulo="Lucratividade">
              <Valor
                numero={r.profitabilityPercent}
                formatar={(n) => `${formatarCasas(n, 2)}%`}
              />
            </Dado>
            <Dado rotulo="Ponto de equilíbrio">
              <Valor
                numero={r.breakEvenBagsPerHectare}
                formatar={(n) => `${formatarCasas(n, 2)} sc/ha`}
              />
              {origemDoPreco && (
                <span className="text-meta text-muted-foreground block font-normal">
                  {origemDoPreco}
                </span>
              )}
            </Dado>
            {mostraPrecoEsperado && (
              <Dado rotulo="Preço esperado">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {formatarMoeda(precoEsperado)}
                  {!somenteLeitura && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="max-lg:h-11"
                      onClick={() => setPrecoAberto(true)}
                    >
                      Alterar preço
                    </Button>
                  )}
                </span>
              </Dado>
            )}
          </dl>
          <p className="text-meta text-muted-foreground">
            Conta pela Embrapa (Circular Técnica 102)
          </p>
        </>
      )}
      <InformarCustoDialog
        aberto={custoAberto}
        aoMudarAberto={setCustoAberto}
        safra={safra}
      />
      <PrecoEsperadoDialog
        aberto={precoAberto}
        aoMudarAberto={setPrecoAberto}
        safra={safra}
        precoAtual={precoEsperado}
      />
    </section>
  )
}
