import type { CamadaAnalise, Talhao } from '@/api/tipos'
import { Label } from '@/components/ui/label'
import { CLASSE_SELECT } from '@/features/talhoes/calculadora/instrumento/painel'
import {
  CAMADAS,
  ligacaoAGravar,
  profundidadeDoLaudo,
  type LigacaoEscolhida,
} from './ligacao'

interface LigacaoDaAmostraProps {
  readonly camada: CamadaAnalise
  /** Os talhões da fazenda do laudo: a amostra só vai para um deles. */
  readonly talhoes: readonly Talhao[]
  readonly valor: LigacaoEscolhida
  readonly aoMudar: (valor: LigacaoEscolhida) => void
}

/**
 * De qual talhão é esta amostra (EXT-09). O laboratório entrega as amostras de vários
 * talhões no mesmo PDF; a ligação leva a amostra para o talhão dela (lista, calculadora,
 * diagnóstico e ZARC). Ela é gravada junto com a confirmação da leitura, sem passo à parte.
 * Quando o laudo não imprime a profundidade, ela é informada aqui — a impressa pelo
 * laboratório não se troca.
 */
export function LigacaoDaAmostra({
  camada,
  talhoes,
  valor,
  aoMudar,
}: LigacaoDaAmostraProps) {
  const doLaudo = profundidadeDoLaudo(camada)
  const pendente = ligacaoAGravar(camada, valor) !== null
  const nomeDoTalhao = talhoes.find((t) => String(t.id) === valor.talhao)?.name

  let situacao = 'Sem ligação, a amostra fica fora dos cálculos.'
  if (pendente) {
    situacao = nomeDoTalhao
      ? `Vai para ${nomeDoTalhao} ao confirmar a leitura.`
      : 'Fica sem ligação ao confirmar a leitura, fora dos cálculos.'
  } else if (nomeDoTalhao) {
    situacao = `Ligada a ${nomeDoTalhao}.`
  }

  return (
    <fieldset className="border-border mb-5 space-y-3 rounded-xl border p-4">
      <legend className="text-foreground px-1 text-sm font-semibold">
        De qual talhão é esta amostra?
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`amostra-talhao-${camada.id}`}>Talhão</Label>
          <select
            id={`amostra-talhao-${camada.id}`}
            value={valor.talhao}
            onChange={(e) => aoMudar({ ...valor, talhao: e.target.value })}
            aria-describedby={`amostra-situacao-${camada.id}`}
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
            value={doLaudo ? '' : valor.profundidade}
            onChange={(e) => aoMudar({ ...valor, profundidade: e.target.value })}
            disabled={doLaudo}
            aria-describedby={`amostra-camada-ajuda-${camada.id}`}
            className={CLASSE_SELECT}
          >
            <option value="">{doLaudo ? 'A do laudo' : 'Não informada'}</option>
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
            {doLaudo
              ? 'O laudo já informa a profundidade desta amostra.'
              : 'Com 0 a 20 cm, o diagnóstico também calcula a calagem.'}
          </p>
        </div>
      </div>
      <p id={`amostra-situacao-${camada.id}`} className="text-muted-foreground text-xs">
        {situacao}
      </p>
    </fieldset>
  )
}
