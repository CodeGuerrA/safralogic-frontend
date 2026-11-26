import { useMemo, useState } from 'react'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import type { CamadaAnalise, CampoRevisavel, UnidadeDoLaudo } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/formatadores'
import { AdubacaoDaCamada } from './AdubacaoDaCamada'
import { CampoDaRevisao } from './CampoDaRevisao'
import { ClassesDaCamada } from './ClassesDaCamada'
import { DemaisResultados } from './DemaisResultados'
import { ConferenciaDosIndices } from './ConferenciaDosIndices'
import {
  camposDaCamada,
  montarRevisao,
  mudou,
  rascunhoInicial,
  type CampoNaTela,
  type Rascunho,
  type Rascunhos,
} from './revisao'

interface RevisaoDaCamadaProps {
  readonly analiseId: number
  readonly camada: CamadaAnalise
  readonly rascunhos: Rascunhos
  readonly aoMudarRascunhos: (rascunhos: Rascunhos) => void
  readonly aoSalvar: (
    valores: Partial<Record<CampoRevisavel, string | null>>,
    unidades: Partial<Record<CampoRevisavel, UnidadeDoLaudo>>,
  ) => Promise<void>
}

type Aviso = { tipo: 'sucesso' | 'erro'; texto: string } | null

/**
 * Os teores de uma camada para conferir com o PDF. Quem converte e reconfere
 * é o backend: aqui só se junta o que mudou e se mostra a resposta.
 */
export function RevisaoDaCamada({
  analiseId,
  camada,
  rascunhos,
  aoMudarRascunhos,
  aoSalvar,
}: RevisaoDaCamadaProps) {
  const campos = useMemo(() => camposDaCamada(camada), [camada])
  const [erros, setErros] = useState<Partial<Record<CampoRevisavel, string>>>({})
  const [salvando, setSalvando] = useState(false)
  const [aviso, setAviso] = useState<Aviso>(null)

  const rascunhoDe = (campo: CampoNaTela) =>
    rascunhos[campo.campo] ?? rascunhoInicial(campo)
  const alterados = campos.filter((campo) => mudou(campo, rascunhoDe(campo))).length

  // Teor que o laudo não trouxe fica recolhido: a lista mostra o que há para conferir.
  const presentes = campos.filter((c) => c.atual.valor !== null || c.lido)
  const ausentes = campos.filter((c) => c.atual.valor === null && !c.lido)
  const troca = presentes.filter((c) => c.descricao.grupo === 'troca')
  const outros = presentes.filter((c) => c.descricao.grupo === 'outros')

  function mudar(campo: CampoRevisavel, rascunho: Rascunho) {
    setAviso(null)
    setErros((atuais) => ({ ...atuais, [campo]: undefined }))
    aoMudarRascunhos({ ...rascunhos, [campo]: rascunho })
  }

  async function salvar() {
    const resultado = montarRevisao(
      campos,
      Object.fromEntries(campos.map((c) => [c.campo, rascunhoDe(c)])),
    )
    if (resultado.tipo === 'invalido') {
      setErros(resultado.erros)
      setAviso({ tipo: 'erro', texto: 'Corrija os campos marcados antes de salvar.' })
      return
    }
    setSalvando(true)
    setAviso(null)
    try {
      await aoSalvar(resultado.valores, resultado.unidades)
      setAviso({
        tipo: 'sucesso',
        texto:
          alterados > 0
            ? 'Correções salvas. A conferência abaixo já usa os novos valores.'
            : 'Leitura confirmada como está.',
      })
    } catch (error) {
      setAviso({
        tipo: 'erro',
        texto:
          error instanceof ApiError
            ? error.message
            : 'Não foi possível salvar. Verifique a conexão e tente de novo.',
      })
    } finally {
      setSalvando(false)
    }
  }

  const lista = (itens: CampoNaTela[]) => (
    <ul className="divide-border divide-y">
      {itens.map((campo) => (
        <CampoDaRevisao
          key={campo.campo}
          idPrefixo={`camada-${camada.id}`}
          campo={campo}
          rascunho={rascunhoDe(campo)}
          erro={erros[campo.campo]}
          aoMudar={(r) => mudar(campo.campo, r)}
        />
      ))}
    </ul>
  )

  return (
    <div className="space-y-6">
      {troca.length > 0 && (
        <section aria-labelledby={`troca-${camada.id}`}>
          <h3 id={`troca-${camada.id}`} className="text-sm font-semibold">
            Complexo de troca
          </h3>
          {lista(troca)}
        </section>
      )}

      {outros.length > 0 && (
        <section aria-labelledby={`outros-${camada.id}`}>
          <h3 id={`outros-${camada.id}`} className="text-sm font-semibold">
            Demais teores
          </h3>
          {lista(outros)}
        </section>
      )}

      <DemaisResultados camada={camada} />

      {ausentes.length > 0 && (
        <details className="group rounded-lg border border-dashed px-4 py-2">
          <summary className="text-muted-foreground hover:text-foreground cursor-pointer py-1 text-sm font-medium">
            {ausentes.length} {plural(ausentes.length, 'teor', 'teores')} que a leitura
            não trouxe ({ausentes.map((c) => c.descricao.sigla).join(', ')})
          </summary>
          <p className="text-muted-foreground mt-1 text-xs">
            Preencha só se o laudo traz e a IA deixou passar.
          </p>
          {lista(ausentes)}
        </details>
      )}

      <ConferenciaDosIndices camada={camada} desatualizada={alterados > 0} />

      <ClassesDaCamada
        analiseId={analiseId}
        camadaId={camada.id}
        desatualizada={alterados > 0}
      />

      {(camada.depthFromCm == null || camada.depthFromCm < 20) && (
        <AdubacaoDaCamada analiseId={analiseId} camadaId={camada.id} />
      )}

      <div className="bg-card border-border sticky -bottom-4 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t py-3 pr-5 pl-5 sm:-bottom-6 sm:-mx-6 sm:-mb-6 sm:pr-6 sm:pl-6">
        <div aria-live="polite" className="min-w-0 text-sm">
          {aviso ? (
            <p
              className={`flex items-start gap-1.5 ${aviso.tipo === 'sucesso' ? 'text-success-strong' : 'text-destructive-strong'}`}
            >
              {aviso.tipo === 'sucesso' ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              ) : (
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              )}
              <span>{aviso.texto}</span>
            </p>
          ) : (
            <p className="text-muted-foreground">
              {alterados > 0
                ? `${alterados} ${plural(alterados, 'teor alterado', 'teores alterados')} nesta camada.`
                : 'Bate com o PDF? Confirme a leitura.'}
            </p>
          )}
        </div>
        <div className="grid auto-cols-fr grid-flow-col gap-2">
          {alterados > 0 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={salvando}
              onClick={() => {
                setErros({})
                setAviso(null)
                aoMudarRascunhos({})
              }}
            >
              Descartar
            </Button>
          )}
          <Button size="sm" loading={salvando} onClick={() => void salvar()}>
            {alterados > 0 ? 'Salvar correções' : 'Confirmar leitura'}
          </Button>
        </div>
      </div>
    </div>
  )
}
