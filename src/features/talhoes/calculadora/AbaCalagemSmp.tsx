import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { calcularCalagemSmp } from '@/api/recursos'
import { ROTULO_PH_ALVO, type CalagemSmp, type PhAlvo } from '@/api/tipos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ResultadoCalculo } from './ResultadoCalculo'

interface AbaCalagemSmpProps {
  /** UF da propriedade — sem ela o backend não tem como avaliar a região. */
  readonly ufFazenda?: string | null
  /** Índice SMP vindo do laudo extraído, quando houver. */
  readonly smpDoLaudo?: number | null
}

const PH_ALVOS: readonly PhAlvo[] = ['PH_5_5', 'PH_6_0', 'PH_6_5']

/**
 * Calagem pelo índice SMP — método oficial do RS e de SC.
 *
 * A dose não sai de fórmula: vem tabelada no Manual de Adubação e de Calagem
 * RS/SC. Por isso a tela mostra a dose da tabela e o fator do PRNT separados —
 * o agrônomo consegue conferir na própria tabela impressa se quiser.
 */
export function AbaCalagemSmp({ ufFazenda, smpDoLaudo }: AbaCalagemSmpProps) {
  const [smp, setSmp] = useState(smpDoLaudo != null ? String(smpDoLaudo) : '')
  const [phAlvo, setPhAlvo] = useState<PhAlvo>('PH_6_0')
  const [prnt, setPrnt] = useState('')
  const [area, setArea] = useState('')
  const [resultado, setResultado] = useState<CalagemSmp | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [calculando, setCalculando] = useState(false)

  async function calcular() {
    const indice = Number(smp.replace(',', '.'))
    const prntNumero = Number(prnt.replace(',', '.'))

    if (!smp || Number.isNaN(indice)) return setErro('Informe o índice SMP do laudo')
    if (!prnt || Number.isNaN(prntNumero) || prntNumero <= 0) {
      return setErro('O PRNT deve ser maior que zero')
    }

    setErro(null)
    setCalculando(true)
    try {
      const areaNumero = Number(area.replace(',', '.'))
      setResultado(
        await calcularCalagemSmp({
          smpIndex: indice,
          targetPh: phAlvo,
          limestonePrnt: prntNumero,
          areaHectares: area && !Number.isNaN(areaNumero) ? areaNumero : undefined,
          stateUf: ufFazenda ?? undefined,
        }),
      )
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível calcular')
      setResultado(null)
    } finally {
      setCalculando(false)
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-muted-foreground text-sm">
        Método oficial do Rio Grande do Sul e de Santa Catarina. A dose vem da tabela do
        manual, indexada pelo índice SMP e pelo pH desejado — não de fórmula.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="smp-indice">Índice SMP</Label>
          <Input
            id="smp-indice"
            type="number"
            step="0.1"
            value={smp}
            onChange={(e) => setSmp(e.target.value)}
            placeholder="5,7"
          />
          <p className="text-muted-foreground text-xs">
            Consta no laudo dos laboratórios do RS e de SC. A tabela vai de 4,4 ou menos até 7,1.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="smp-ph">pH em água desejado</Label>
          <select
            id="smp-ph"
            value={phAlvo}
            onChange={(e) => setPhAlvo(e.target.value as PhAlvo)}
            className="border-input bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 text-sm transition-colors focus-visible:ring-4 focus-visible:outline-none"
          >
            {PH_ALVOS.map((p) => (
              <option key={p} value={p}>
                {ROTULO_PH_ALVO[p]}
              </option>
            ))}
          </select>
          <p className="text-muted-foreground text-xs">
            6,0 para soja, milho, trigo e feijão. Em plantio direto consolidado sem restrição na
            camada de 10–20 cm, o manual indica ¼ da dose indicada para pH 6,0, em superfície e
            limitada a 5 t/ha (PRNT 100%); não aplicar com V de 65% ou mais e saturação por Al
            abaixo de 10% (Tabela 5.3).
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="smp-prnt">PRNT do calcário (%)</Label>
          <Input
            id="smp-prnt"
            type="number"
            step="1"
            value={prnt}
            onChange={(e) => setPrnt(e.target.value)}
            placeholder="85"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="smp-area">Área a corrigir (ha)</Label>
          <Input
            id="smp-area"
            type="number"
            step="0.1"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="opcional"
          />
        </div>
      </div>

      {erro && (
        <p role="alert" className="text-destructive-strong text-sm">
          {erro}
        </p>
      )}

      <Button type="button" loading={calculando} onClick={() => void calcular()}>
        Calcular
      </Button>

      {resultado && (
        <>
          {resultado.regionWarning && (
            <p
              role="alert"
              className="bg-destructive-subtle text-destructive-strong ring-destructive/20 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{resultado.regionWarning}</span>
            </p>
          )}

          {resultado.lowBufferWarning && (
            <p
              role="status"
              className="bg-warning-subtle text-warning-strong ring-warning/30 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{resultado.lowBufferWarning}</span>
            </p>
          )}

          <ResultadoCalculo
            metodo={resultado.method}
            itens={[
              {
                rotulo: 'Dose de calcário',
                valor: resultado.dosePerHectareTons,
                unidade: 't/ha',
                destaque: true,
              },
              {
                rotulo: 'Total para a área',
                valor: resultado.totalTons,
                unidade: 't',
                ausenteExplicacao: 'Informe a área para ver o total.',
              },
              {
                rotulo: 'Dose da tabela (PRNT 100%)',
                valor: resultado.tabulatedDoseTons,
                unidade: 't/ha',
              },
              {
                rotulo: 'Fator do PRNT',
                valor: resultado.correctionFactor,
              },
            ]}
          />
        </>
      )}
    </div>
  )
}
