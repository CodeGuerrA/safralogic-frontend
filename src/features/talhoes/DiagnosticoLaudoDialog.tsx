import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, Loader2, TriangleAlert } from 'lucide-react'
import { gerarDiagnosticoLaudo } from '@/api/recursos'
import { ApiError } from '@/api/client'
import { ROTULO_METODO, type AnaliseSolo } from '@/api/tipos'
import { buttonVariants } from '@/components/ui/button-variants'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface DiagnosticoLaudoDialogProps {
  readonly talhaoId: number
  /** O laudo do diagnóstico; nulo com o diálogo fechado. */
  readonly analise: AnaliseSolo | null
  readonly aoFechar: () => void
}

/**
 * Diagnóstico do talhão sob demanda (INT-02): abrir já gera — a escolha foi feita no
 * menu — e mostra o que entrou no histórico e o que ficou pendente, com o motivo.
 */
export function DiagnosticoLaudoDialog({
  talhaoId,
  analise,
  aoFechar,
}: DiagnosticoLaudoDialogProps) {
  const queryClient = useQueryClient()
  const diagnostico = useMutation({
    mutationFn: gerarDiagnosticoLaudo,
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ['calculos-agronomicos', talhaoId],
      }),
  })
  const { mutate, reset } = diagnostico
  // Um disparo por abertura: o StrictMode roda o efeito duas vezes, e dois diagnósticos
  // simultâneos do mesmo laudo duplicariam os automáticos.
  const disparadoPara = useRef<number | null>(null)

  useEffect(() => {
    if (!analise) {
      disparadoPara.current = null
      reset()
      return
    }
    if (disparadoPara.current === analise.id) return
    disparadoPara.current = analise.id
    mutate(analise.id)
  }, [analise, mutate, reset])

  const resultado = diagnostico.data
  return (
    <Dialog open={!!analise} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Diagnóstico do laudo</DialogTitle>
          <DialogDescription>
            {analise?.fileName}. Os cálculos entram no histórico como automáticos e trocam
            os automáticos anteriores deste laudo; os que você salvou ficam.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4" aria-live="polite">
          {diagnostico.isPending && (
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Calculando a partir das camadas do laudo...
            </p>
          )}
          {diagnostico.isError && (
            <p role="alert" className="text-destructive text-sm">
              {diagnostico.error instanceof ApiError
                ? diagnostico.error.message
                : 'Não foi possível gerar o diagnóstico. Tente de novo.'}
            </p>
          )}
          {resultado && (
            <>
              <section className="space-y-2">
                <h3 className="text-foreground text-sm font-semibold">
                  {resultado.generated.length === 0
                    ? 'Nenhum cálculo gerado'
                    : `${resultado.generated.length} cálculos no histórico`}
                </h3>
                {resultado.generated.length > 0 && (
                  <ul className="space-y-1.5">
                    {resultado.generated.map((item) => (
                      <li
                        key={item.calculationId}
                        className="flex items-start gap-2 text-sm"
                      >
                        <CircleCheck
                          className="text-success-strong mt-0.5 size-4 shrink-0"
                          aria-hidden
                        />
                        <span>
                          {ROTULO_METODO[item.method]}
                          <span className="text-muted-foreground">, {item.layer}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              {resultado.pending.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-foreground text-sm font-semibold">Pendências</h3>
                  <ul className="space-y-1.5">
                    {resultado.pending.map((pendencia) => (
                      <li key={pendencia} className="flex items-start gap-2 text-sm">
                        <TriangleAlert
                          className="text-warning-strong mt-0.5 size-4 shrink-0"
                          aria-hidden
                        />
                        <span>{pendencia}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <p className="text-muted-foreground text-xs">
                A calagem sai como a necessidade do manual para PRNT 100%: ajuste pelo
                PRNT do calcário comprado na calculadora.
              </p>
              <Link
                to={`/talhoes/${talhaoId}/calculadora/historico`}
                className={buttonVariants({ variant: 'secondary', size: 'sm' })}
              >
                Ver no histórico
              </Link>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
