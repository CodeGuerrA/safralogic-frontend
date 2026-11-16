import { useState, type SubmitEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { lancarColheita, type ColheitaPayload } from '@/api/recursos'
import { ApiError } from '@/api/client'
import type { Ciclo } from '@/api/tipos'
import {
  formatarCasas,
  formatarMoeda,
  lerDecimalBrasileiro as lerNumero,
} from '@/lib/formatadores'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ColheitaFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** A safra que recebe a colheita; com colheita já lançada, o formulário a corrige. */
  readonly safra: Ciclo | null
  readonly talhaoId: number
  readonly aoSalvar: (safra: Ciclo) => void
}

interface Campos {
  readonly sacas: string
  readonly area: string
  readonly preco: string
}

type Erros = Partial<Record<keyof Campos, string>>

const CODIGO_AREA_MAIOR = 'CYCLE_HARVEST_AREA_EXCEEDS_FIELD'

/**
 * Mostra o valor como veio do servidor, sem arredondar (a área tem até 4 casas) e
 * sem milhar: o campo lê o ponto como milhar, e o valor escrito de volta não pode mudar.
 */
const texto = (valor: number | null | undefined, maximoDeCasas: number) =>
  valor == null
    ? ''
    : valor.toLocaleString('pt-BR', {
        useGrouping: false,
        minimumFractionDigits: 2,
        maximumFractionDigits: maximoDeCasas,
      })

/** Limites do servidor (`RecordHarvestRequest`): dígitos inteiros e casas decimais. */
const LIMITES = {
  sacas: { inteiros: 10, casas: 2, rotulo: 'sacas' },
  area: { inteiros: 8, casas: 4, rotulo: 'área' },
  preco: { inteiros: 8, casas: 2, rotulo: 'preço' },
} as const

function casasDecimais(valor: number): number {
  const escrito = String(valor)
  if (escrito.includes('e')) return Number.POSITIVE_INFINITY
  return escrito.split('.')[1]?.length ?? 0
}

/** Mensagem do limite do servidor que o número ultrapassa, ou `undefined` se cabe. */
function passaDoLimite(valor: number, campo: keyof typeof LIMITES): string | undefined {
  const { inteiros, casas } = LIMITES[campo]
  if (casasDecimais(valor) > casas) return `Use até ${casas} casas decimais.`
  if (String(Math.trunc(Math.abs(valor))).length > inteiros)
    return `Use até ${inteiros} dígitos antes da vírgula.`
  return undefined
}

function validar(campos: Campos): {
  erros: Erros
  corpo: ColheitaPayload | null
} {
  const erros: Erros = {}
  const sacas = lerNumero(campos.sacas)
  const area = lerNumero(campos.area)
  const preco = lerNumero(campos.preco)

  if (sacas.tipo === 'vazio') erros.sacas = 'Informe as sacas colhidas.'
  else if (sacas.tipo === 'invalido' || sacas.valor < 0)
    erros.sacas = 'Digite um número igual ou maior que zero.'
  else erros.sacas = passaDoLimite(sacas.valor, 'sacas')

  if (area.tipo === 'invalido' || (area.tipo === 'numero' && area.valor <= 0))
    erros.area = 'Digite uma área maior que zero, ou deixe vazio.'
  else if (area.tipo === 'numero') erros.area = passaDoLimite(area.valor, 'area')

  if (preco.tipo === 'invalido' || (preco.tipo === 'numero' && preco.valor <= 0))
    erros.preco = 'Digite um preço maior que zero, ou deixe vazio.'
  else if (preco.tipo === 'numero') erros.preco = passaDoLimite(preco.valor, 'preco')

  for (const campo of ['sacas', 'area', 'preco'] as const) {
    if (erros[campo] === undefined) delete erros[campo]
  }
  if (Object.keys(erros).length > 0 || sacas.tipo !== 'numero')
    return { erros, corpo: null }
  return {
    erros,
    corpo: {
      harvestedBags: sacas.valor,
      ...(area.tipo === 'numero' && { harvestedAreaHectares: area.valor }),
      ...(preco.tipo === 'numero' && { salePricePerBag: preco.valor }),
    },
  }
}

function Mensagem({ id, children }: { readonly id: string; readonly children?: string }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="text-meta text-destructive-strong font-medium">
      {children}
    </p>
  )
}

/** Lançar ou corrigir a colheita da safra: sacas, área colhida e preço da saca. */
export function ColheitaFormDialog({
  aberto,
  aoMudarAberto,
  safra,
  talhaoId,
  aoSalvar,
}: ColheitaFormDialogProps) {
  const queryClient = useQueryClient()
  const corrigindo = safra?.harvestedBags != null
  const inicial: Campos = {
    sacas: texto(safra?.harvestedBags, 2),
    area: texto(safra?.harvestedAreaHectares, 4),
    preco: texto(safra?.salePricePerBag, 2),
  }
  const [campos, setCampos] = useState<Campos>(inicial)
  const [erros, setErros] = useState<Erros>({})
  const [erroApi, setErroApi] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  // Reabrir (ou trocar de safra) recomeça dos valores da safra, sem sobra do rascunho anterior.
  const [chave, setChave] = useState<string>('')
  const chaveAtual = `${aberto}-${safra?.id}`
  if (chave !== chaveAtual) {
    setChave(chaveAtual)
    if (aberto) {
      setCampos(inicial)
      setErros({})
      setErroApi(null)
    }
  }

  const alterado =
    campos.sacas !== inicial.sacas ||
    campos.area !== inicial.area ||
    campos.preco !== inicial.preco
  const sacasLidas = lerNumero(campos.sacas)
  const areaLida = lerNumero(campos.area)
  const precoLido = lerNumero(campos.preco)
  const faltam = sacasLidas.tipo === 'numero' ? 0 : 1

  function mudar(campo: keyof Campos, valor: string) {
    setCampos((atuais) => ({ ...atuais, [campo]: valor }))
    setErros((atuais) => ({ ...atuais, [campo]: undefined }))
  }

  async function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!safra) return
    const { erros: novos, corpo } = validar(campos)
    setErros(novos)
    if (!corpo) {
      // Leva o foco ao primeiro campo com erro, para quem usa teclado ou leitor de tela.
      const primeiro = (['sacas', 'area', 'preco'] as const).find((campo) => novos[campo])
      if (primeiro) document.getElementById(`colheita-${primeiro}`)?.focus()
      return
    }
    setEnviando(true)
    setErroApi(null)
    try {
      const salva = await lancarColheita(safra.id, corpo)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ciclos', talhaoId] }),
        queryClient.invalidateQueries({ queryKey: ['resultado-da-safra', safra.id] }),
        queryClient.invalidateQueries({ queryKey: ['resultados-do-talhao', talhaoId] }),
      ])
      aoMudarAberto(false)
      aoSalvar(salva)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setErroApi('Não foi possível salvar a colheita.')
      } else if (error.status === 400 && isAreaMaior(error)) {
        // O erro é do campo da área: aparece nele, e não no topo da janela.
        setErros({ area: error.message })
      } else {
        setErroApi(error.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={corrigindo ? 'Corrigir colheita' : 'Lançar colheita'}
      descricao={safra?.name}
      rotuloPrincipal="Salvar colheita"
      aoEnviar={enviar}
      enviando={enviando}
      erro={erroApi}
      alterado={alterado}
      oQueSePerde="a colheita"
      faltam={faltam}
      paraQue={corrigindo ? 'salvar a correção' : 'lançar a colheita'}
      resumo={{
        titulo: 'Resumo da colheita',
        linhas: [
          {
            rotulo: 'Safra',
            valor: safra?.name,
            vazio: 'Sem safra',
          },
          {
            rotulo: 'Sacas colhidas',
            valor:
              sacasLidas.tipo === 'numero'
                ? `${formatarCasas(sacasLidas.valor, 2)} sacas`
                : undefined,
            vazio: 'Digite as sacas colhidas',
          },
          {
            rotulo: 'Área colhida',
            valor:
              areaLida.tipo === 'numero'
                ? `${areaLida.valor.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} ha`
                : undefined,
            vazio: 'Usa a área do talhão',
          },
          {
            rotulo: 'Preço da saca',
            valor:
              precoLido.tipo === 'numero' ? formatarMoeda(precoLido.valor) : undefined,
            vazio: 'Sem preço informado',
          },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Colheita"
        description="Quanto saiu do talhão e de que parte dele. É a base do resultado da safra."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="colheita-sacas">Sacas colhidas</Label>
            <Input
              id="colheita-sacas"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={campos.sacas}
              onChange={(e) => mudar('sacas', e.target.value)}
              invalid={!!erros.sacas}
              aria-describedby={erros.sacas ? 'erro-colheita-sacas' : undefined}
            />
            <Mensagem id="erro-colheita-sacas">{erros.sacas}</Mensagem>
          </div>

          <div className="space-y-2">
            <Label htmlFor="colheita-area">
              Área colhida (ha){' '}
              <span className="text-muted-foreground font-normal">(opcional)</span>
            </Label>
            <Input
              id="colheita-area"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={campos.area}
              onChange={(e) => mudar('area', e.target.value)}
              invalid={!!erros.area}
              aria-describedby={`dica-colheita-area${erros.area ? ' erro-colheita-area' : ''}`}
            />
            <p id="dica-colheita-area" className="text-meta text-muted-foreground">
              Vazio usa a área do talhão.
            </p>
            <Mensagem id="erro-colheita-area">{erros.area}</Mensagem>
          </div>
        </div>
      </FormSection>

      <FormSection
        number={2}
        title="Venda"
        description="O preço da saca, para calcular a receita e o lucro da safra."
        optional
      >
        <div className="space-y-2 sm:max-w-xs">
          <Label htmlFor="colheita-preco">
            Preço da saca (R$){' '}
            <span className="text-muted-foreground font-normal">(opcional)</span>
          </Label>
          <Input
            id="colheita-preco"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={campos.preco}
            onChange={(e) => mudar('preco', e.target.value)}
            invalid={!!erros.preco}
            aria-describedby={erros.preco ? 'erro-colheita-preco' : undefined}
          />
          <Mensagem id="erro-colheita-preco">{erros.preco}</Mensagem>
        </div>
      </FormSection>
    </ModalPadrao>
  )
}

function isAreaMaior(error: ApiError): boolean {
  const corpo = error.details as { code?: string; errorCode?: string } | undefined
  const codigo = corpo?.code ?? corpo?.errorCode
  // O corpo do erro traz `code` (AdvancedErrorResponse); aceita o nome do enum e a chave de
  // mensagem. Sem o código, o 400 é de outra validação (sacas, preço) e vai para o topo.
  const normalizado = codigo?.toUpperCase().replaceAll(/[.-]/g, '_')
  return normalizado === CODIGO_AREA_MAIOR
}
