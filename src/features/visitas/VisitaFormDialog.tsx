import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useWatch } from 'react-hook-form'
import { ApiError } from '@/api/client'
import {
  atualizarVisita,
  buscarFotoVisita,
  criarVisita,
  enviarFotoVisita,
} from '@/api/recursos'
import type { Visita } from '@/api/tipos'
import { FormSection } from '@/components/ui/form-section'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { GaleriaFotosVisita } from './GaleriaFotosVisita'
import { SeletorDiagnosticos } from './SeletorDiagnosticos'
import { useVisitaForm } from './useVisitaForm'
import type { DiagnosticoSelecionado, FotoDraft } from './tipos'
import { invalidarVisitas } from './chavesDeVisitas'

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
  return 'Registrar visita'
}

function descricaoDialog(somenteLeitura: boolean, visita: Visita | null | undefined) {
  if (somenteLeitura) return 'Visita finalizada — somente leitura.'
  if (visita) return 'Atualize os dados da visita técnica.'
  return 'Inicie a safra do talhão antes de registrar uma visita.'
}

function dataBr(iso: string | undefined) {
  if (!iso) return undefined
  const [ano, mes, dia] = iso.split('-')
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : undefined
}

function textoDeContagem(quantidade: number, singular: string, plural: string) {
  return quantidade === 1 ? `1 ${singular}` : `${quantidade} ${plural}`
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

  const [diagnosticos, setDiagnosticos] = useState<DiagnosticoSelecionado[]>(
    visita?.diagnosticItems ?? [],
  )
  const [fotos, setFotos] = useState<FotoDraft[]>([])
  const [carregandoFotos, setCarregandoFotos] = useState(!!visita?.fotos.length)
  const [erroApi, setErroApi] = useState<string | null>(null)

  /*
   * Reabrir (ou trocar de visita) recomeça do que está gravado. Zera durante a
   * renderização, sem efeito (react.dev, "You Might Not Need an Effect"); o efeito
   * abaixo fica só com o que é externo: buscar as fotos.
   */
  const [origem, setOrigem] = useState({ visita, aberto })
  if (origem.visita !== visita || origem.aberto !== aberto) {
    setOrigem({ visita, aberto })
    setDiagnosticos(visita?.diagnosticItems ?? [])
    setErroApi(null)
    setFotos([])
    setCarregandoFotos(!!visita?.fotos.length)
  }

  useEffect(() => {
    if (!visita || visita.fotos.length === 0) return

    let cancelado = false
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

  const [titulo, data] = useWatch({ control: form.control, name: ['title', 'date'] })
  const faltam = (titulo?.trim() ? 0 : 1) + (data ? 0 : 1)
  const fotosAtivas = fotos.filter((f) => !f.marcadaParaRemocao).length

  const alterado =
    form.formState.isDirty ||
    JSON.stringify(diagnosticos) !== JSON.stringify(visita?.diagnosticItems ?? []) ||
    fotos.some((f) => f.arquivoBruto || f.marcadaParaRemocao)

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

      await invalidarVisitas(queryClient)
      aoMudarAberto(false)
      aoSalvar(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar a visita.',
      )
    }
  })

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={tituloDialog(somenteLeitura, visita)}
      descricao={descricaoDialog(somenteLeitura, visita)}
      rotuloPrincipal={somenteLeitura ? undefined : 'Salvar visita'}
      aoEnviar={aoSubmeter}
      enviando={form.formState.isSubmitting}
      erro={erroApi}
      alterado={!somenteLeitura && alterado}
      oQueSePerde={visita ? 'as alterações' : 'a visita'}
      faltam={faltam}
      paraQue="registrar a visita"
      resumo={{
        titulo: 'Resumo da visita',
        linhas: [
          { rotulo: 'Título', valor: titulo?.trim(), vazio: 'Dê um título à visita' },
          { rotulo: 'Data', valor: dataBr(data), vazio: 'Escolha a data' },
          {
            rotulo: 'Diagnósticos',
            valor: diagnosticos.length
              ? textoDeContagem(diagnosticos.length, 'item marcado', 'itens marcados')
              : undefined,
            vazio: 'Nenhum item marcado',
          },
          {
            rotulo: 'Fotos',
            valor: fotosAtivas
              ? textoDeContagem(fotosAtivas, 'foto', 'fotos')
              : undefined,
            vazio: 'Sem fotos',
          },
          {
            rotulo: 'Depois de salvar',
            valor:
              'A visita entra na linha do tempo do talhão e pode ser finalizada depois.',
            vazio: '',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Qual visita"
        description="O título e a data identificam a visita na linha do tempo do talhão."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="visita-title">Título</Label>
            <Input
              id="visita-title"
              disabled={somenteLeitura}
              invalid={!!form.formState.errors.title}
              aria-describedby={
                form.formState.errors.title ? 'erro-visita-title' : undefined
              }
              {...form.register('title')}
            />
            {form.formState.errors.title && (
              <p
                id="erro-visita-title"
                className="text-meta text-destructive-strong font-medium"
              >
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
              aria-describedby={
                form.formState.errors.date ? 'erro-visita-date' : undefined
              }
              {...form.register('date')}
            />
            {form.formState.errors.date && (
              <p
                id="erro-visita-date"
                className="text-meta text-destructive-strong font-medium"
              >
                {form.formState.errors.date.message}
              </p>
            )}
          </div>
        </div>
      </FormSection>

      <FormSection
        number={2}
        title="O que foi visto"
        description="O diagnóstico do talhão e o que foi feito, para quem acompanha depois entender a situação."
      >
        <div className="space-y-2">
          <Label htmlFor="visita-diagnostico">
            Diagnóstico geral{' '}
            <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>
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
          <Label htmlFor="visita-atividades">
            Atividades realizadas{' '}
            <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>
          <Textarea
            id="visita-atividades"
            disabled={somenteLeitura}
            {...form.register('atividades')}
          />
        </div>
      </FormSection>

      <FormSection
        number={3}
        title="Próximas etapas e fotos"
        description="O que fica combinado para a próxima visita e o registro visual do talhão."
        optional
      >
        <div className="space-y-2">
          <Label htmlFor="visita-proximas-etapas">
            Próximas etapas{' '}
            <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>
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
      </FormSection>
    </ModalPadrao>
  )
}
