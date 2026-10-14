import { useMemo, useState } from 'react'
import { Controller } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { listarCiclosDoTalhao } from '@/api/recursos'
import type { Fazenda, Operacao, Talhao } from '@/api/tipos'
import { formatarArea, formatarData } from '@/lib/formatadores'
import { useOperacaoForm } from './useOperacaoForm'
import { APARENCIA_OPERACAO, TIPOS_OPERACAO } from './aparencia'
import { PainelRiscoClimatico } from './PainelRiscoClimatico'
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
  const precisaEscolherTalhao = fieldId === undefined

  const [fazendaEscolhida, setFazendaEscolhida] = useState<number | null>(null)
  const [talhaoEscolhido, setTalhaoEscolhido] = useState<number | null>(null)

  /*
   * Cascata em vez de lista única: nome de talhão só é único dentro da fazenda
   * ("Talhão 01" pode existir em várias), então escolher a fazenda antes tira a
   * ambiguidade e encurta a lista. Mesma ordem do cadastro de talhão.
   *
   * O filtro é feito aqui e não com GET /fields?farmId=: a página já carregou
   * todos os talhões do usuário para desenhar o calendário, e refazer a busca
   * por fazenda seria uma ida à rede para dados que já estão em memória.
   */
  const talhoesDaFazenda = useMemo(
    () => (talhoes ?? []).filter((t) => t.farmId === fazendaEscolhida),
    [talhoes, fazendaEscolhida],
  )

  // Reabrir não pode herdar a escolha anterior: seria fácil registrar a
  // operação no lugar errado sem notar. Zera durante a renderização, sem efeito
  // (react.dev, "You Might Not Need an Effect").
  const [abertoAntes, setAbertoAntes] = useState(aberto)
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto)
    if (aberto) {
      setFazendaEscolhida(null)
      setTalhaoEscolhido(null)
    }
  }

  const talhaoEfetivo = fieldId ?? talhaoEscolhido

  /*
   * Quando o talhão vem da escolha do usuário, o ciclo ativo também precisa
   * sair dele — é o mesmo caminho que a tela do talhão já usa, com a mesma
   * queryKey, então a resposta costuma vir do cache.
   */
  const ciclos = useQuery({
    queryKey: ['ciclos', talhaoEscolhido],
    queryFn: () => listarCiclosDoTalhao(talhaoEscolhido!),
    enabled: precisaEscolherTalhao && talhaoEscolhido !== null,
  })
  const cicloEfetivo = precisaEscolherTalhao
    ? (ciclos.data?.find((c) => c.status === 'ACTIVE')?.id ?? null)
    : (cicloAtivoId ?? null)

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
    )

  const tipoSelecionado = watch('type')
  const dataSelecionada = watch('date')
  const horaSelecionada = watch('time')
  const areaDigitada = watch('area')
  const ehColheita = tipoSelecionado === 'HARVESTING'

  const fazendaNome = (fazendas ?? []).find((f) => f.id === fazendaEscolhida)?.name
  const talhaoNome = (talhoes ?? []).find((t) => t.id === talhaoEfetivo)?.name
  const areaValida = Number.isFinite(areaDigitada) && areaDigitada > 0

  // Obrigatórios pelo schema (tipo já nasce preenchido) mais o talhão, que
  // fica fora do formulário mas é necessário para salvar.
  const faltam =
    (talhaoEfetivo === null ? 1 : 0) +
    (dataSelecionada ? 0 : 1) +
    (horaSelecionada ? 0 : 1) +
    (areaValida ? 0 : 1)

  const rotuloTalhao = [fazendaNome, talhaoNome].filter(Boolean).join(' / ')
  const quando = [
    dataSelecionada ? formatarData(dataSelecionada) : '',
    horaSelecionada ? `às ${horaSelecionada}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={operacao ? 'Editar operação' : 'Agendar operação'}
      descricao={
        operacao
          ? 'Atualize os dados da operação.'
          : 'Fica registrada como pendente: finalize depois de realizada.'
      }
      rotuloPrincipal="Salvar operação"
      aoEnviar={onSubmit}
      enviando={isSubmitting}
      // Sem talhão não há a quem vincular a operação: o hook receberia 0 e o backend
      // responderia com um erro que não explica nada. O motivo fica ao lado do seletor.
      desabilitado={talhaoEfetivo === null}
      erro={erroApi}
      alterado={alterado || fazendaEscolhida !== null}
      oQueSePerde={operacao ? 'as alterações' : 'a operação'}
      faltam={faltam}
      paraQue={operacao ? 'salvar a operação' : 'agendar a operação'}
      resumo={{
        titulo: 'Resumo da operação',
        linhas: [
          {
            rotulo: 'Tipo',
            valor: tipoSelecionado
              ? APARENCIA_OPERACAO[tipoSelecionado].rotulo
              : undefined,
            vazio: 'Escolha o tipo',
          },
          {
            rotulo: 'Talhão',
            valor:
              rotuloTalhao || (fieldId !== undefined ? 'Talhão desta página' : undefined),
            vazio: 'Escolha a fazenda e o talhão',
          },
          {
            rotulo: 'Data e horário',
            valor: quando,
            vazio: 'Escolha a data e o horário',
          },
          {
            rotulo: 'Área',
            valor: areaValida ? formatarArea(areaDigitada) : undefined,
            vazio: 'Digite a área em hectares',
          },
          {
            rotulo: 'Depois de salvar',
            valor: 'A operação entra na agenda e no talhão como pendente.',
            vazio: '',
          },
        ],
      }}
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
        {precisaEscolherTalhao && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="operacao-fazenda">Fazenda</Label>
              {/*
                  String vazia, e não `undefined`, para "nada escolhido": com
                  undefined o Select nasce não-controlado e passa a controlado na
                  primeira escolha, o que o React acusa em aviso de console.
                */}
              <Select
                value={fazendaEscolhida === null ? '' : String(fazendaEscolhida)}
                onValueChange={(valor) => {
                  setFazendaEscolhida(Number(valor))
                  // Trocar de fazenda invalida o talhão: mantê-lo deixaria
                  // selecionado um talhão que nem aparece mais na lista.
                  setTalhaoEscolhido(null)
                }}
              >
                <SelectTrigger id="operacao-fazenda" aria-label="Fazenda">
                  <SelectValue placeholder="Selecione a fazenda" />
                </SelectTrigger>
                <SelectContent>
                  {(fazendas ?? []).map((fazenda) => (
                    <SelectItem key={fazenda.id} value={String(fazenda.id)}>
                      {fazenda.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="operacao-talhao">Talhão</Label>
              <Select
                value={talhaoEscolhido === null ? '' : String(talhaoEscolhido)}
                onValueChange={(valor) => setTalhaoEscolhido(Number(valor))}
                disabled={fazendaEscolhida === null}
              >
                <SelectTrigger id="operacao-talhao" aria-label="Talhão">
                  <SelectValue
                    placeholder={
                      fazendaEscolhida === null
                        ? 'Escolha a fazenda antes'
                        : 'Selecione o talhão'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {talhoesDaFazenda.map((talhao) => (
                    <SelectItem key={talhao.id} value={String(talhao.id)}>
                      {talhao.name}
                      {talhao.area ? ` (${formatarArea(talhao.area)})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fazendaEscolhida !== null && talhoesDaFazenda.length === 0 && (
                <p className="text-muted-foreground text-xs">
                  Esta fazenda ainda não tem talhão cadastrado.
                </p>
              )}
            </div>
          </div>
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
      </FormSection>

      <FormSection
        number={3}
        title="Execução"
        description="Área, quem executa e o que será aplicado ou colhido."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="operacao-area">Área (ha)</Label>
            <Input
              id="operacao-area"
              type="number"
              step="0.01"
              min="0.01"
              invalid={!!errors.area}
              aria-describedby={errors.area ? 'erro-operacao-area' : undefined}
              {...register('area', { valueAsNumber: true })}
            />
            {errors.area && (
              <p
                id="erro-operacao-area"
                className="text-meta text-destructive-strong font-medium"
              >
                {errors.area.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="operacao-equipment">
              Equipamento{' '}
              <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input id="operacao-equipment" {...register('equipment')} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="operacao-operator">
            Operador <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>
          <Input id="operacao-operator" {...register('operator')} />
        </div>

        {ehColheita ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="operacao-crop-variety">
                  Variedade da cultura{' '}
                  <span className="text-muted-foreground font-normal">(opcional)</span>
                </Label>
                <Input id="operacao-crop-variety" {...register('cropVariety')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="operacao-yield">
                  Estimativa (sc/ha){' '}
                  <span className="text-muted-foreground font-normal">(opcional)</span>
                </Label>
                <Input
                  id="operacao-yield"
                  type="number"
                  step="0.1"
                  {...register('estimatedYield')}
                />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="operacao-moisture">
                  Umidade dos grãos (%){' '}
                  <span className="text-muted-foreground font-normal">(opcional)</span>
                </Label>
                <Input
                  id="operacao-moisture"
                  type="number"
                  step="0.1"
                  {...register('grainMoisture')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="operacao-destination">
                  Destino / Armazém{' '}
                  <span className="text-muted-foreground font-normal">(opcional)</span>
                </Label>
                <Input id="operacao-destination" {...register('destination')} />
              </div>
            </div>
          </>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="operacao-product">
                Produto{' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input id="operacao-product" {...register('productDescription')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="operacao-dosage">
                Dosagem{' '}
                <span className="text-muted-foreground font-normal">(opcional)</span>
              </Label>
              <Input id="operacao-dosage" {...register('dosage')} />
            </div>
          </div>
        )}
      </FormSection>
    </ModalPadrao>
  )
}
