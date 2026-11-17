import { useId, useState } from 'react'
import type { CamadaAnalise, Talhao } from '@/api/tipos'
import { Button } from '@/components/ui/button'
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
 * A que talhão pertence esta amostra (EXT-09). Ela já vem com o talhão de onde o laudo foi
 * anexado, mostrado em linhas de rótulo e valor; "Alterar" abre os campos (padrão Disclosure
 * do WAI-ARIA APG) para o laudo com amostras de lugares diferentes. A ligação é gravada junto
 * com a confirmação da leitura, sem passo à parte. A camada só aparece quando o laudo não
 * imprime a profundidade — a impressa pelo laboratório não se troca.
 */
export function LigacaoDaAmostra({
  camada,
  talhoes,
  valor,
  aoMudar,
}: LigacaoDaAmostraProps) {
  const [aberto, setAberto] = useState(false)
  const idPainel = useId()
  const doLaudo = profundidadeDoLaudo(camada)
  const pendente = ligacaoAGravar(camada, valor) !== null
  const nomeDoTalhao = talhoes.find((t) => String(t.id) === valor.talhao)?.name
  const camadaEscolhida = CAMADAS.find((c) => c.valor === valor.profundidade)

  const idSituacao = `amostra-situacao-${camada.id}`
  const situacao = nomeDoTalhao
    ? `Vai para ${nomeDoTalhao} ao confirmar a leitura.`
    : 'Fica sem ligação ao confirmar a leitura, fora dos cálculos.'
  const descricao = pendente ? idSituacao : undefined

  let talhaoMostrado = 'Sem ligação, fora dos cálculos'
  if (nomeDoTalhao) talhaoMostrado = nomeDoTalhao
  else if (valor.talhao) talhaoMostrado = `Talhão ${valor.talhao}`

  return (
    <div className="border-border mb-5 space-y-3 border-b pb-4">
      <div className="flex items-start justify-between gap-3">
        <dl className="grid min-w-0 flex-1 grid-cols-[6rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm max-[360px]:grid-cols-1 max-[360px]:gap-y-0">
          <dt className="text-muted-foreground min-h-6">Talhão</dt>
          <dd className="text-foreground min-h-6 font-medium max-[360px]:mb-1">
            {talhaoMostrado}
          </dd>
          {!doLaudo && (
            <>
              <dt className="text-muted-foreground min-h-6">Camada</dt>
              <dd className="text-foreground min-h-6 font-medium">
                {camadaEscolhida?.rotulo ?? 'Não informada'}
              </dd>
            </>
          )}
        </dl>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="min-h-11 shrink-0"
          aria-expanded={aberto}
          aria-controls={idPainel}
          aria-describedby={descricao}
          onClick={() => setAberto((atual) => !atual)}
        >
          {aberto ? 'Fechar' : 'Alterar'}
        </Button>
      </div>
      <div id={idPainel} hidden={!aberto}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`amostra-talhao-${camada.id}`}>Talhão</Label>
            <select
              id={`amostra-talhao-${camada.id}`}
              value={valor.talhao}
              onChange={(e) => aoMudar({ ...valor, talhao: e.target.value })}
              aria-describedby={descricao}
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
          {!doLaudo && (
            <div className="space-y-1.5">
              <Label htmlFor={`amostra-camada-${camada.id}`}>Camada amostrada</Label>
              <select
                id={`amostra-camada-${camada.id}`}
                value={valor.profundidade}
                onChange={(e) => aoMudar({ ...valor, profundidade: e.target.value })}
                aria-describedby={`amostra-camada-ajuda-${camada.id}`}
                className={CLASSE_SELECT}
              >
                <option value="">Não informada</option>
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
                Com 0 a 20 cm, o diagnóstico também calcula a calagem.
              </p>
            </div>
          )}
        </div>
      </div>
      {pendente && (
        <p id={idSituacao} className="text-muted-foreground text-xs">
          {situacao}
        </p>
      )}
    </div>
  )
}
