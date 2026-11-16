import { useState, type ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import { buscarFotoVisita } from '@/api/recursos'
import type { Visita } from '@/api/tipos'
import { formatarData } from '@/lib/formatadores'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Dado } from '@/components/ResumoDaFicha'
import { LightboxFotoDialog } from './LightboxFotoDialog'
import { ROTULO_SEVERIDADE, VARIANTE_SEVERIDADE } from './aparencia'

interface VisitaDetalheDialogProps {
  /** A visita aberta; nula com a janela fechada. */
  readonly visita: Visita | null
  /** Nome da safra a que a visita pertence, quando a lista de safras já chegou. */
  readonly nomeDaSafra?: string
  readonly aoFechar: () => void
  /** Visita em andamento: edita e finaliza daqui. Finalizada é só leitura. */
  readonly aoEditar?: (visita: Visita) => void
  readonly aoFinalizar?: (visita: Visita) => void
  /** Safra encerrada: a janela só lê, sem Editar nem Finalizar, mesmo com a visita em andamento. */
  readonly somenteLeitura?: boolean
}

/** Parte da janela: faixa de título tingida (a mesma dos cadastros) e os dados embaixo. */
function Parte({
  titulo,
  children,
}: {
  readonly titulo: string
  readonly children: ReactNode
}) {
  return (
    <section aria-label={titulo} className="border-border border-b last:border-b-0">
      <h3 className="bg-muted/60 border-border text-corpo border-b px-5 py-3 font-semibold">
        {titulo}
      </h3>
      <dl className="divide-border divide-y px-5 py-3">{children}</dl>
    </section>
  )
}

/** Texto digitado pela pessoa: guarda as quebras de linha. Vazio diz que não foi registrado. */
function Texto({ valor, vazio }: { readonly valor: string; readonly vazio: string }) {
  if (!valor.trim())
    return <span className="text-muted-foreground font-normal">{vazio}</span>
  return <span className="font-normal whitespace-pre-line">{valor}</span>
}

/**
 * Leitura de uma visita técnica em janela: tudo o que foi feito, em partes com título e
 * um dado por linha. Finalizada, só lê; em andamento, o rodapé leva a Editar e a
 * Finalizar (a ação principal é uma só, a última).
 */
export function VisitaDetalheDialog({
  visita: visitaAberta,
  nomeDaSafra,
  aoFechar,
  aoEditar,
  aoFinalizar,
  somenteLeitura = false,
}: VisitaDetalheDialogProps) {
  // Ao fechar, a visita vira null antes de a janela terminar de sair: guardar a última
  // evita o título trocar para "Visita" e o conteúdo sumir durante a saída.
  const [ultima, setUltima] = useState(visitaAberta)
  if (visitaAberta && visitaAberta !== ultima) setUltima(visitaAberta)
  const visita = visitaAberta ?? ultima
  const [fotoAberta, setFotoAberta] = useState<number | null>(null)
  const fotos = useQueries({
    queries: (visita?.fotos ?? []).map((chave) => ({
      queryKey: ['foto-visita', chave],
      queryFn: () => buscarFotoVisita(chave),
      staleTime: Infinity,
    })),
  })

  const finalizada = visita?.status === 'FINALIZED'
  const naoRegistrado = finalizada ? 'Não registrado' : 'Ainda não registrado'

  return (
    <>
      <ModalPadrao
        aberto={!!visitaAberta}
        aoMudarAberto={(aberto) => !aberto && aoFechar()}
        titulo={visita?.title ?? 'Visita'}
        largura="larga"
        rodape={
          visita && !finalizada && !somenteLeitura && aoEditar && aoFinalizar ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => aoEditar(visita)}
              >
                Editar visita
              </Button>
              <Button
                type="button"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => aoFinalizar(visita)}
              >
                Finalizar visita
              </Button>
            </>
          ) : undefined
        }
      >
        {visita && (
          <div className="-mx-5 -my-5">
            <Parte titulo="A visita">
              <Dado rotulo="Situação">
                {finalizada ? (
                  <Badge variant="success">Finalizada</Badge>
                ) : (
                  <Badge variant="warning">Em andamento</Badge>
                )}
              </Dado>
              <Dado rotulo="Data">{formatarData(visita.date)}</Dado>
              <Dado rotulo="Início">{visita.horaInicio || 'Não registrado'}</Dado>
              <Dado rotulo="Término">
                {finalizada && visita.horaFim ? (
                  <>
                    {visita.horaFim}
                    {visita.dataFim && visita.dataFim !== visita.date
                      ? `, em ${formatarData(visita.dataFim)}`
                      : ''}
                  </>
                ) : (
                  <span className="text-muted-foreground font-normal">Em andamento</span>
                )}
              </Dado>
              {nomeDaSafra && <Dado rotulo="Safra">{nomeDaSafra}</Dado>}
            </Parte>

            <Parte titulo="O que foi visto">
              <Dado rotulo="Diagnóstico">
                <Texto valor={visita.diagnostico} vazio={naoRegistrado} />
              </Dado>
              {visita.diagnosticItems.length > 0 ? (
                visita.diagnosticItems.map((item) => (
                  <Dado key={item.id} rotulo={item.name}>
                    <Badge variant={VARIANTE_SEVERIDADE[item.nivel]}>
                      {ROTULO_SEVERIDADE[item.nivel]}
                    </Badge>
                  </Dado>
                ))
              ) : (
                <Dado rotulo="Problemas">
                  <span className="text-muted-foreground font-normal">
                    Nenhum item marcado
                  </span>
                </Dado>
              )}
            </Parte>

            <Parte titulo="O que foi feito">
              <Dado rotulo="Atividades">
                <Texto valor={visita.atividades} vazio={naoRegistrado} />
              </Dado>
            </Parte>

            <Parte titulo="Recomendações">
              <Dado rotulo="Próximas etapas">
                <Texto valor={visita.proximasEtapas} vazio={naoRegistrado} />
              </Dado>
            </Parte>

            {visita.fotos.length > 0 && (
              <section
                aria-label="Fotos"
                className="border-border border-b last:border-b-0"
              >
                <h3 className="bg-muted/60 border-border text-corpo border-b px-5 py-3 font-semibold">
                  Fotos
                  <span className="text-muted-foreground ml-2 font-normal tabular-nums">
                    {visita.fotos.length}
                  </span>
                </h3>
                <ul className="grid grid-cols-3 gap-3 px-5 py-4 sm:grid-cols-4">
                  {fotos.map((resultado, indice) => (
                    <li key={visita.fotos[indice]}>
                      {resultado.data ? (
                        <button
                          type="button"
                          aria-label={`Ver foto ${indice + 1} de ${visita.fotos.length}`}
                          onClick={() => setFotoAberta(indice)}
                          className="rounded-controle block aspect-square w-full overflow-hidden"
                        >
                          <img
                            src={resultado.data}
                            alt=""
                            className="border-border size-full rounded-[inherit] border object-cover"
                          />
                        </button>
                      ) : (
                        <div className="bg-muted rounded-controle aspect-square w-full animate-pulse" />
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </ModalPadrao>

      <LightboxFotoDialog
        aberto={fotoAberta !== null}
        aoMudarAberto={(aberto) => !aberto && setFotoAberta(null)}
        fotos={(visita?.fotos ?? []).map((chave, indice) => ({
          url: fotos[indice]?.data ?? '',
          nome: chave.replace(/^[0-9a-f-]+-/, '') || 'foto.jpg',
        }))}
        indiceInicial={fotoAberta ?? 0}
        titulo={visita?.title}
      />
    </>
  )
}
