import { useQuery } from '@tanstack/react-query'
import { Info } from 'lucide-react'
import { obterInterpretacaoCamada } from '@/api/recursos'
import type { ClasseDoAtributo } from '@/api/tipos'
import { Button } from '@/components/ui/button'

const INDICES = new Set<ClasseDoAtributo['attribute']>([
  'BASE_SATURATION',
  'ALUMINUM_SATURATION',
])
const lista = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })

interface ClassesDaCamadaProps {
  readonly analiseId: number
  readonly camadaId: number
  readonly desatualizada: boolean
}

/** Até duas casas: o K convertido de cmolc chega com quatro, e a tela não precisa delas. */
function valorNaUnidade(classe: ClasseDoAtributo): string {
  if (classe.value == null) return 'Sem valor no laudo'
  const numero = classe.value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  if (!classe.unitSymbol) return numero
  // "33,6%" junto, como a conferência dos índices; unidade de teor com espaço.
  return classe.unitSymbol === '%' ? `${numero}%` : `${numero} ${classe.unitSymbol}`
}

/**
 * Onde a classe fica na escala do manual. Sem cor de bom ou ruim de propósito: "Alto"
 * é bom no cálcio e ruim no m%, e a escala só diz a posição.
 */
function Escala({ classe }: { readonly classe: ClasseDoAtributo }) {
  return (
    <span aria-hidden className="flex gap-0.5">
      {classe.scale.map((nome, indice) => (
        <span
          key={nome}
          className={`h-1.5 w-4 rounded-full ${indice + 1 === classe.position ? 'bg-foreground' : 'bg-border'}`}
        />
      ))}
    </span>
  )
}

function LinhaDaClasse({ classe }: { readonly classe: ClasseDoAtributo }) {
  const temClasse = classe.status === 'AVAILABLE'
  return (
    <li
      aria-label={classe.label}
      className="grid gap-x-4 gap-y-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto]"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium">{classe.label}</p>
        <p className="text-muted-foreground text-xs tabular-nums">
          {valorNaUnidade(classe)}
        </p>
      </div>
      {temClasse ? (
        <div className="flex flex-col gap-1 sm:items-end">
          <p className="text-sm font-semibold">{classe.className}</p>
          <div className="flex items-center gap-2">
            <Escala classe={classe} />
            <span className="text-muted-foreground text-xs tabular-nums">
              {classe.position}ª de {classe.scale.length} classes
            </span>
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm sm:text-right">Sem classe</p>
      )}
      <p className="text-muted-foreground text-xs sm:col-span-2">
        {temClasse ? classe.source : classe.reason}
      </p>
    </li>
  )
}

/** Uma situação por vez, nesta ordem: carregando, erro, motivo único de não ter classe, lista. */
function situacaoDasClasses(
  consulta: { readonly isPending: boolean; readonly isError: boolean },
  motivoUnico: unknown,
) {
  if (consulta.isPending) return 'carregando'
  if (consulta.isError) return 'erro'
  return motivoUnico ? 'motivo' : 'lista'
}

/**
 * Ca, Mg, K, V% e m% da camada nas classes do manual da região da fazenda (INT-01). A
 * classificação é do backend, com os teores salvos; aqui só se mostra a tabela usada, o
 * motivo quando não há classe e o que foi assumido.
 */
export function ClassesDaCamada({
  analiseId,
  camadaId,
  desatualizada,
}: ClassesDaCamadaProps) {
  const consulta = useQuery({
    queryKey: ['interpretacao-camada', analiseId, camadaId],
    queryFn: () => obterInterpretacaoCamada(analiseId, camadaId),
  })
  const tituloId = `classes-${camadaId}`
  const premissasId = `premissas-${camadaId}`
  const dados = consulta.data
  const manual = dados?.manual ?? null
  const premissas = [...new Set(dados?.attributes.flatMap((a) => a.assumptions) ?? [])]
  // O que o laudo não traz vira uma frase só; V% e m% ficam, porque o motivo (falta um teor) importa.
  const semValor = (dados?.attributes ?? []).filter(
    (a) => a.status === 'NOT_AVAILABLE' && a.value == null && !INDICES.has(a.attribute),
  )
  const naLista = (dados?.attributes ?? []).filter((a) => !semValor.includes(a))
  // Camada sem nenhuma classe pelo mesmo motivo (subsolo): uma frase, não cinco iguais.
  const motivos = new Set(naLista.map((a) => a.reason))
  const motivoUnico =
    naLista.length > 0 &&
    naLista.every((a) => a.status === 'NOT_AVAILABLE') &&
    motivos.size === 1
      ? [...motivos][0]
      : null
  const estado = situacaoDasClasses(consulta, motivoUnico)
  const naoTraz =
    semValor.length > 0 ? (
      <p className="text-muted-foreground text-xs">
        O laudo não traz {lista.format(semValor.map((a) => a.label))}.
      </p>
    ) : null

  return (
    <section aria-labelledby={tituloId} className="space-y-3">
      <div>
        <h3 id={tituloId} className="text-sm font-semibold">
          Classes pelo manual da região
        </h3>
        {manual && (
          <p className="mt-0.5 text-xs">
            Manual: <cite>{manual}</cite>
          </p>
        )}
        <p className="text-muted-foreground mt-0.5 text-xs">
          {desatualizada
            ? 'Mostra os valores salvos. Salve para classificar de novo com o que você alterou.'
            : 'Com os teores salvos desta camada.'}
        </p>
      </div>

      {estado === 'carregando' && (
        <output className="text-muted-foreground block text-sm">
          Classificando pelos manuais…
        </output>
      )}
      {estado === 'erro' && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-destructive-strong text-sm">
            Não foi possível carregar as classes desta camada.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void consulta.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}
      {estado === 'motivo' && (
        <>
          <p className="text-muted-foreground text-sm">
            Sem classe nesta camada. {motivoUnico}
          </p>
          {naoTraz}
        </>
      )}
      {estado === 'lista' && (
        <>
          <ul className="divide-border divide-y">
            {naLista.map((classe) => (
              <LinhaDaClasse key={classe.attribute} classe={classe} />
            ))}
          </ul>
          {naoTraz}
          {premissas.length > 0 && (
            <div className="bg-muted/50 rounded-lg px-3 py-2.5">
              <p
                id={premissasId}
                className="flex items-center gap-1.5 text-xs font-medium"
              >
                <Info className="size-3.5 shrink-0" aria-hidden />O que foi assumido
              </p>
              <ul
                aria-labelledby={premissasId}
                className="text-muted-foreground mt-1 list-disc space-y-0.5 pl-5 text-xs"
              >
                {premissas.map((premissa) => (
                  <li key={premissa}>{premissa}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  )
}
