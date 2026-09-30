import { useState } from 'react'
import { Link2 } from 'lucide-react'
import type { CamadaAnalise, Talhao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { CLASSE_SELECT } from '@/features/talhoes/calculadora/instrumento/painel'

/** As camadas de amostragem dos manuais; 0–20 cm é a da calagem. */
const CAMADAS = [
  { valor: '0-20', rotulo: '0 a 20 cm', de: 0, ate: 20 },
  { valor: '0-10', rotulo: '0 a 10 cm (plantio direto)', de: 0, ate: 10 },
  { valor: '20-40', rotulo: '20 a 40 cm', de: 20, ate: 40 },
] as const

interface LigacaoDaAmostraProps {
  readonly camada: CamadaAnalise
  /** Os talhões da fazenda do laudo: a amostra só vai para um deles. */
  readonly talhoes: readonly Talhao[]
  readonly aoLigar: (
    fieldId: number | null,
    camada: { de: number; ate: number } | null,
  ) => Promise<void>
}

/**
 * De qual talhão é esta amostra (EXT-09). O laboratório entrega as amostras de vários
 * talhões no mesmo PDF; ligar leva a amostra para o talhão dela (lista, calculadora e
 * diagnóstico). Quando o laudo não imprime a profundidade, ela é informada aqui — a
 * impressa pelo laboratório não se troca.
 */
export function LigacaoDaAmostra({ camada, talhoes, aoLigar }: LigacaoDaAmostraProps) {
  const profundidadeDoLaudo = camada.depthFromCm != null && !camada.depthFromLink
  const [talhao, setTalhao] = useState(camada.fieldId ? String(camada.fieldId) : '')
  const [profundidade, setProfundidade] = useState(
    camada.depthFromLink ? `${camada.depthFromCm}-${camada.depthToCm}` : '',
  )
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function salvar() {
    setSalvando(true)
    setErro(null)
    const escolhida = CAMADAS.find((c) => c.valor === profundidade)
    try {
      await aoLigar(
        talhao ? Number(talhao) : null,
        !profundidadeDoLaudo && escolhida
          ? { de: escolhida.de, ate: escolhida.ate }
          : null,
      )
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar a ligação.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <fieldset className="border-border mb-5 space-y-3 rounded-xl border p-4">
      <legend className="text-foreground px-1 text-sm font-semibold">
        De qual talhão é esta amostra?
      </legend>
      <p className="text-muted-foreground text-xs leading-relaxed">
        O laudo traz várias amostras. Ligada ao talhão, a amostra aparece nele e entra no
        diagnóstico dele; sem ligação, fica fora dos cálculos.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`amostra-talhao-${camada.id}`}>Talhão</Label>
          <select
            id={`amostra-talhao-${camada.id}`}
            value={talhao}
            onChange={(e) => setTalhao(e.target.value)}
            className={CLASSE_SELECT}
          >
            <option value="">Sem ligação</option>
            {talhoes.map((t) => (
              <option key={t.id} value={String(t.id)}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`amostra-camada-${camada.id}`}>Camada amostrada</Label>
          <select
            id={`amostra-camada-${camada.id}`}
            value={profundidadeDoLaudo ? '' : profundidade}
            onChange={(e) => setProfundidade(e.target.value)}
            disabled={profundidadeDoLaudo}
            aria-describedby={`amostra-camada-ajuda-${camada.id}`}
            className={CLASSE_SELECT}
          >
            <option value="">
              {profundidadeDoLaudo ? 'A do laudo' : 'Não informada'}
            </option>
            {CAMADAS.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.rotulo}
              </option>
            ))}
          </select>
          <p
            id={`amostra-camada-ajuda-${camada.id}`}
            className="text-muted-foreground text-xs"
          >
            {profundidadeDoLaudo
              ? 'O laudo já informa a profundidade desta amostra.'
              : 'Com 0 a 20 cm, o diagnóstico também calcula a calagem.'}
          </p>
        </div>
      </div>
      {erro && (
        <p role="alert" className="text-destructive text-sm">
          {erro}
        </p>
      )}
      <Button
        size="sm"
        variant="secondary"
        onClick={() => void salvar()}
        disabled={salvando}
      >
        <Link2 aria-hidden />
        {salvando ? 'Salvando...' : 'Salvar ligação'}
      </Button>
    </fieldset>
  )
}
