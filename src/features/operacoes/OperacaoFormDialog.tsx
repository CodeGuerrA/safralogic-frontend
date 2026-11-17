import { Controller } from 'react-hook-form'
import type { Fazenda, Operacao, Talhao } from '@/api/tipos'
import { InsumosDaOperacao } from '@/features/estoque/InsumosDaOperacao'
import {
  custoPrevistoDaLinha,
  useInsumosDaOperacao,
} from '@/features/estoque/useInsumosDaOperacao'
import { AvisoJanelaPlantio } from '@/features/zarc/AvisoJanelaPlantio'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { APARENCIA_OPERACAO, TIPOS_OPERACAO } from './aparencia'
import { CampoCusto } from './CampoCusto'
import { CamposDaExecucao } from './CamposDaExecucao'
import { EscolhaDeTalhao } from './EscolhaDeTalhao'
import { PainelRiscoClimatico } from './PainelRiscoClimatico'
import { resumoDaOperacao } from './resumoDaOperacao'
import { useOperacaoForm } from './useOperacaoForm'
import { useTalhaoDaOperacao } from './useTalhaoDaOperacao'

interface OperacaoFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição; ausente = criação. */
  readonly operacao?: Operacao | null
  /**
   * Talhão dono da operação. Omitir quando o diálogo é aberto de um lugar que
   * não conhece o talhão — o calendário geral — e aí ele pergunta ao usuário.
   */
  readonly fieldId?: number
  /** Só faz sentido junto de `fieldId`; sem ele, o ciclo é derivado da escolha. */
  readonly cicloAtivoId?: number | null
  /** Talhões oferecidos quando não há `fieldId`. */
  readonly talhoes?: Talhao[]
  /** Fazendas dos talhões, para agrupá-los na lista. */
  readonly fazendas?: Fazenda[]
  /** Data já preenchida ao criar — o dia clicado no calendário. */
  readonly dataInicial?: string
  readonly aoSalvar: (operacao: Operacao) => void
}

const TEXTOS = {
  criar: {
    titulo: 'Agendar operação',
    descricao: 'Fica registrada como pendente: finalize depois de realizada.',
    oQueSePerde: 'a operação',
    paraQue: 'agendar a operação',
  },
  editar: {
    titulo: 'Editar operação',
    descricao: 'Atualize os dados da operação.',
    oQueSePerde: 'as alterações',
    paraQue: 'salvar a operação',
  },
}

export function OperacaoFormDialog({
  aberto,
  aoMudarAberto,
  operacao = null,
  fieldId,
  cicloAtivoId,
  talhoes,
  fazendas,
  dataInicial,
  aoSalvar,
}: OperacaoFormDialogProps) {
  const talhao = useTalhaoDaOperacao({ aberto, fieldId, cicloAtivoId, talhoes })
  const { talhaoEfetivo, cicloEfetivo, fazendaEscolhida, precisaEscolher } = talhao

  const insumos = useInsumosDaOperacao(operacao, aberto)

  const { register, control, watch, errors, isSubmitting, alterado, onSubmit, erroApi } =
    useOperacaoForm(
      operacao,
      talhaoEfetivo ?? 0,
      cicloEfetivo,
      aberto,
      (resultado) => {
        aoMudarAberto(false)
        aoSalvar(resultado)
      },
      dataInicial,
      async (resultado) => {
        // Colheita não consome insumo; quem trocou o tipo para Colheita esvazia a lista.
        if (resultado.type === 'HARVESTING' && insumos.linhas.length > 0) {
          insumos.setLinhas([])
        }
        await insumos.salvar(resultado.id, resultado.type === 'HARVESTING')
      },
    )

  const tipoSelecionado = watch('type')
  const dataSelecionada = watch('date')
  const horaSelecionada = watch('time')
  const areaDigitada = watch('area')
  const ehColheita = tipoSelecionado === 'HARVESTING'
  const insumosInvalidos = ehColheita ? 0 : insumos.invalidas

  const fazendaNome = (fazendas ?? []).find((f) => f.id === fazendaEscolhida)?.name
  const talhaoNome = (talhoes ?? []).find((t) => t.id === talhaoEfetivo)?.name
  const { faltam, linhas } = resumoDaOperacao({
    tipo: tipoSelecionado,
    rotuloTalhao: [fazendaNome, talhaoNome].filter(Boolean).join(' / '),
    talhaoDaPagina: !precisaEscolher,
    temTalhao: talhaoEfetivo !== null,
    data: dataSelecionada,
    hora: horaSelecionada,
    area: areaDigitada,
    custo: watch('cost'),
    custosDosInsumos: ehColheita
      ? []
      : insumos.linhas.flatMap((l) => custoPrevistoDaLinha(l) ?? []),
  })
  const textos = operacao ? TEXTOS.editar : TEXTOS.criar

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={textos.titulo}
      descricao={textos.descricao}
      rotuloPrincipal="Salvar operação"
      aoEnviar={onSubmit}
      enviando={isSubmitting}
      // Sem talhão não há a quem vincular a operação: o hook receberia 0 e o backend
      // responderia com um erro que não explica nada. O motivo fica ao lado do seletor.
      desabilitado={talhaoEfetivo === null || insumosInvalidos > 0}
      erro={erroApi}
      alterado={alterado || fazendaEscolhida !== null || insumos.linhas.length > 0}
      oQueSePerde={textos.oQueSePerde}
      faltam={faltam + insumosInvalidos}
      paraQue={textos.paraQue}
      resumo={{ titulo: 'Resumo da operação', linhas }}
    >
      <FormSection
        number={1}
        title="Tipo e talhão"
        description="Onde a operação acontece e o que será feito."
      >
        {/*
            Fora do formulário do react-hook-form de propósito: o talhão define
            a QUAL registro a operação pertence e de onde sai o ciclo, não é um
            campo do payload como os demais. Só aparece quando quem abriu o
            diálogo não sabe o talhão.
          */}
        {precisaEscolher && (
          <EscolhaDeTalhao
            fazendas={fazendas ?? []}
            talhoesDaFazenda={talhao.talhoesDaFazenda}
            fazendaEscolhida={fazendaEscolhida}
            talhaoEscolhido={talhao.talhaoEscolhido}
            aoEscolherFazenda={talhao.escolherFazenda}
            aoEscolherTalhao={talhao.escolherTalhao}
          />
        )}

        <div className="space-y-2">
          <Label htmlFor="operacao-tipo">Tipo</Label>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="operacao-tipo" aria-label="Tipo">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_OPERACAO.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>
                      {APARENCIA_OPERACAO[tipo].rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </FormSection>

      <FormSection
        number={2}
        title="Quando"
        description="Dia e hora previstos; o risco do clima aparece conforme a escolha."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="operacao-date">Data</Label>
            <Input
              id="operacao-date"
              type="date"
              invalid={!!errors.date}
              aria-describedby={errors.date ? 'erro-operacao-date' : undefined}
              {...register('date')}
            />
            {errors.date && (
              <p
                id="erro-operacao-date"
                className="text-meta text-destructive-strong font-medium"
              >
                {errors.date.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="operacao-time">Horário</Label>
            <Input
              id="operacao-time"
              type="time"
              invalid={!!errors.time}
              aria-describedby={errors.time ? 'erro-operacao-time' : undefined}
              {...register('time')}
            />
            {errors.time && (
              <p
                id="erro-operacao-time"
                className="text-meta text-destructive-strong font-medium"
              >
                {errors.time.message}
              </p>
            )}
          </div>
        </div>

        {/*
            `talhaoEfetivo`, não `fieldId`: aberto pelo calendário a prop vem
            undefined e o hook do painel (`enabled: !!fieldId`) ficava desligado
            -- a análise climática não acontecia, e nada na tela denunciava isso.
          */}
        <PainelRiscoClimatico
          fieldId={talhaoEfetivo ?? 0}
          type={tipoSelecionado}
          date={dataSelecionada}
        />
        <AvisoJanelaPlantio
          fieldId={talhaoEfetivo ?? 0}
          type={tipoSelecionado}
          date={dataSelecionada}
        />
      </FormSection>

      <FormSection
        number={3}
        title="Execução"
        description="Área, quem executa e o que será aplicado ou colhido."
      >
        <CamposDaExecucao register={register} errors={errors} ehColheita={ehColheita} />
      </FormSection>

      {!ehColheita && (
        <FormSection
          number={4}
          title="Insumos usados"
          description="O que sai do estoque da fazenda quando a operação for finalizada."
          optional
        >
          <InsumosDaOperacao
            linhas={insumos.linhas}
            aoMudar={insumos.setLinhas}
            fazendaId={talhao.fazendaDoEstoque}
            carregando={insumos.carregando}
          />
        </FormSection>
      )}
      <FormSection
        number={ehColheita ? 4 : 5}
        title="Custo"
        description="Quanto a operação custou, para fechar o custo da safra."
        optional
      >
        <CampoCusto
          id="operacao-custo"
          erro={errors.cost?.message}
          {...register('cost')}
        />
      </FormSection>
    </ModalPadrao>
  )
}
