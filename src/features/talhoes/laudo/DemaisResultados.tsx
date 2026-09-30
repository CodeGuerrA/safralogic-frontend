import type { CamadaAnalise, ExtratorDoLaudo } from '@/api/tipos'

const EXTRATOR: Record<ExtratorDoLaudo, string> = {
  RESIN: 'Resina',
  MEHLICH_1: 'Mehlich-1',
  MEHLICH_3: 'Mehlich-3',
  BRAY_1: 'Bray-1',
  OTHER: 'Outro, informado no laudo',
  UNKNOWN: 'O laudo não informa',
}

interface Resultado {
  readonly rotulo: string
  readonly valor: string
}

function numero(valor: number, unidade: string): string {
  const texto = valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
  return unidade === '%' ? `${texto}%` : `${texto} ${unidade}`
}

/** Os resultados que existem nesta camada, na ordem em que o laudo costuma trazê-los. */
function resultados(camada: CamadaAnalise): Resultado[] {
  const lista: Resultado[] = []
  const extrator = (rotulo: string, valor?: ExtratorDoLaudo | null) => {
    if (valor) lista.push({ rotulo, valor: EXTRATOR[valor] })
  }
  const teor = (rotulo: string, valor: number | null | undefined, unidade: string) => {
    if (valor != null) lista.push({ rotulo, valor: numero(valor, unidade) })
  }
  extrator('Extrator do P', camada.phosphorusMethod)
  extrator('Extrator do K', camada.potassiumMethod)
  if (camada.phCacl2 != null)
    lista.push({ rotulo: 'pH em CaCl₂', valor: numero(camada.phCacl2, '') })
  teor('Enxofre (S)', camada.sulfur, 'mg/dm³')
  teor('Boro (B)', camada.boron, 'mg/dm³')
  teor('Cobre (Cu)', camada.copper, 'mg/dm³')
  teor('Ferro (Fe)', camada.iron, 'mg/dm³')
  teor('Manganês (Mn)', camada.manganese, 'mg/dm³')
  teor('Zinco (Zn)', camada.zinc, 'mg/dm³')
  teor('Areia', camada.sandPercent, '%')
  teor('Silte', camada.siltPercent, '%')
  return lista
}

/**
 * O que o laudo traz além dos teores de troca (EXT-07): extratores, pH em CaCl₂, enxofre,
 * micronutrientes e textura. Só leitura por ora (decisão do Carlos, 30/09); some quando a
 * camada não tem nada disso, como as lidas antes da EXT-07.
 */
export function DemaisResultados({ camada }: { readonly camada: CamadaAnalise }) {
  const lista = resultados(camada)
  if (lista.length === 0) return null
  const tituloId = `demais-resultados-${camada.id}`

  return (
    <section aria-labelledby={tituloId}>
      <h3 id={tituloId} className="text-sm font-semibold">
        Demais resultados do laudo
      </h3>
      <p className="text-muted-foreground mt-0.5 text-xs">
        Como o laudo imprime. Para corrigir, confira no PDF.
      </p>
      <dl className="divide-border mt-2 divide-y">
        {lista.map((item) => (
          <div
            key={item.rotulo}
            className="flex items-baseline justify-between gap-4 py-2 text-sm"
          >
            <dt className="text-muted-foreground">{item.rotulo}</dt>
            <dd className="text-right font-medium tabular-nums">{item.valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
