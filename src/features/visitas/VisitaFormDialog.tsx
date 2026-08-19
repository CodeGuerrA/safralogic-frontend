import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { ApiError } from '@/api/client'
import { atualizarVisita, buscarFotoVisita, criarVisita, enviarFotoVisita } from '@/api/recursos'
import type { Visita } from '@/api/tipos'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { GaleriaFotosVisita } from './GaleriaFotosVisita'
import { SeletorDiagnosticos } from './SeletorDiagnosticos'
import { useVisitaForm } from './useVisitaForm'
import type { DiagnosticoSelecionado, FotoDraft } from './tipos'

interface VisitaFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição/visualização; ausente = criação. */
  readonly visita?: Visita | null
  readonly fieldId: number
  readonly aoSalvar: (visita: Visita) => void
}

function tituloDialog(somenteLeitura: boolean, visita: Visita | null | undefined) {
  if (somenteLeitura) return `Visita — ${visita?.title}`
  if (visita) return 'Editar visita'
  return 'Nova visita'
}

function descricaoDialog(somenteLeitura: boolean, visita: Visita | null | undefined) {
  if (somenteLeitura) return 'Visita finalizada — somente leitura.'
  if (visita) return 'Atualize os dados da visita técnica.'
  return 'Requer ciclo ativo no talhão.'
}

export function VisitaFormDialog({
  aberto,
  aoMudarAberto,
  visita = null,
  fieldId,
  aoSalvar,
}: VisitaFormDialogProps) {
  const queryClient = useQueryClient()
  const form = useVisitaForm(visita, aberto)
  const somenteLeitura = visita?.status === 'FINALIZED'

  const [diagnosticos, setDiagnosticos] = useState<DiagnosticoSelecionado[]>([])
  const [fotos, setFotos] = useState<FotoDraft[]>([])
  const [carregandoFotos, setCarregandoFotos] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  useEffect(() => {
    setDiagnosticos(visita?.diagnosticItems ?? [])
    setErroApi(null)

    if (!visita || visita.fotos.length === 0) {
      setFotos([])
      return
    }

    let cancelado = false
    setCarregandoFotos(true)
    Promise.all(
      visita.fotos.map(async (chave): Promise<FotoDraft> => ({
        chave,
        url: await buscarFotoVisita(chave),
        nome: chave.replace(/^[0-9a-f-]+-/, '') || 'foto.jpg',
        arquivoBruto: null,
        marcadaParaRemocao: false,
      })),
    )
      .then((resolvidas) => {
        if (!cancelado) setFotos(resolvidas)
      })
      .finally(() => {
        if (!cancelado) setCarregandoFotos(false)
      })

    return () => {
      cancelado = true
    }
  }, [visita, aberto])

  const aoSubmeter = form.handleSubmit(async (valores) => {
    setErroApi(null)
    try {
      const diagnosticItems = diagnosticos.map((d) => ({ name: d.name, nivel: d.nivel }))
      let resultado: Visita
      if (visita) {
        resultado = await atualizarVisita(visita.id, {
          title: valores.title,
          diagnostico: valores.diagnostico,
          atividades: valores.atividades,
          proximasEtapas: valores.proximasEtapas,
          diagnosticItems,
          fotos: fotos
            .filter((f) => !f.arquivoBruto && !f.marcadaParaRemocao)
            .map((f) => f.chave),
        })
      } else {
        resultado = await criarVisita(fieldId, {
          title: valores.title,
          date: valores.date,
          diagnostico: valores.diagnostico,
          atividades: valores.atividades,
          proximasEtapas: valores.proximasEtapas,
          diagnosticItems,
        })
      }

      const fotosNovas = fotos.filter((f) => f.arquivoBruto && !f.marcadaParaRemocao)
      for (const foto of fotosNovas) {
        resultado = await enviarFotoVisita(resultado.id, foto.arquivoBruto!)
      }

      await queryClient.invalidateQueries({ queryKey: ['visitas', fieldId] })
      aoMudarAberto(false)
      aoSalvar(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar a visita.',
      )
    }
  })

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{tituloDialog(somenteLeitura, visita)}</DialogTitle>
          <DialogDescription>{descricaoDialog(somenteLeitura, visita)}</DialogDescription>
        </DialogHeader>

        {erroApi && (
          <div
            role="alert"
            className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mt-4 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{erroApi}</span>
          </div>
        )}

        <form onSubmit={aoSubmeter} noValidate className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="visita-title">Título</Label>
              <Input
                id="visita-title"
                disabled={somenteLeitura}
                invalid={!!form.formState.errors.title}
                aria-describedby={form.formState.errors.title ? 'erro-visita-title' : undefined}
                {...form.register('title')}
              />
              {form.formState.errors.title && (
                <p id="erro-visita-title" className="text-destructive text-xs">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="visita-date">Data</Label>
              <Input
                id="visita-date"
                type="date"
                disabled={somenteLeitura || !!visita}
                invalid={!!form.formState.errors.date}
                aria-describedby={form.formState.errors.date ? 'erro-visita-date' : undefined}
                {...form.register('date')}
              />
              {form.formState.errors.date && (
                <p id="erro-visita-date" className="text-destructive text-xs">
                  {form.formState.errors.date.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="visita-diagnostico">Diagnóstico geral</Label>
            <Textarea
              id="visita-diagnostico"
              disabled={somenteLeitura}
              {...form.register('diagnostico')}
            />
          </div>

          <SeletorDiagnosticos
            selecionados={diagnosticos}
            aoMudar={setDiagnosticos}
            somenteLeitura={somenteLeitura}
          />

          <div className="space-y-2">
            <Label htmlFor="visita-atividades">Atividades realizadas</Label>
            <Textarea
              id="visita-atividades"
              disabled={somenteLeitura}
              {...form.register('atividades')}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="visita-proximas-etapas">Próximas etapas</Label>
            <Textarea
              id="visita-proximas-etapas"
              disabled={somenteLeitura}
              {...form.register('proximasEtapas')}
            />
          </div>

          <GaleriaFotosVisita
            fotos={fotos}
            aoMudar={setFotos}
            somenteLeitura={somenteLeitura}
            carregando={carregandoFotos}
          />

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => aoMudarAberto(false)}>
              {somenteLeitura ? 'Fechar' : 'Cancelar'}
            </Button>
            {!somenteLeitura && (
              <Button type="submit" loading={form.formState.isSubmitting}>
                Salvar
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
