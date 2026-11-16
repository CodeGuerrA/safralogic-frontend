import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { atualizarInsumo, criarInsumo } from '@/api/recursos'
import {
  GRUPOS_INSUMO,
  ROTULO_GRUPO,
  ROTULO_UNIDADE,
  UNIDADES_INSUMO,
  type Fazenda,
  type GrupoInsumo,
  type Insumo,
  type UnidadeInsumo,
} from '@/api/tipos'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Campo } from './Campo'
import { lerValor } from './numero'

interface InsumoFormDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  /** Presente = edição (nome, grupo e mínimo); ausente = cadastro. */
  readonly insumo?: Insumo | null
  readonly fazendas: Fazenda[]
  /** Fazenda já escolhida no filtro da lista, para nascer preenchida. */
  readonly fazendaInicial?: number | null
  readonly aoSalvar: (insumo: Insumo) => void
}

/**
 * Cadastra ou edita o insumo do depósito de uma fazenda. A unidade e a fazenda ficam fixas
 * depois do cadastro, porque o saldo está nelas. O saldo inicial entra no extrato como uma compra:
 * o saldo é sempre a soma dos lançamentos, nunca um número digitado.
 */
export function InsumoFormDialog({
  aberto,
  aoMudarAberto,
  insumo = null,
  fazendas,
  fazendaInicial = null,
  aoSalvar,
}: InsumoFormDialogProps) {
  const queryClient = useQueryClient()
  const [nome, setNome] = useState('')
  const [grupo, setGrupo] = useState<GrupoInsumo | ''>('')
  const [unidade, setUnidade] = useState<UnidadeInsumo | ''>('')
  const [fazendaId, setFazendaId] = useState('')
  const [minimo, setMinimo] = useState('')
  const [saldoInicial, setSaldoInicial] = useState('')
  const [precoInicial, setPrecoInicial] = useState('')
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  // Reabrir parte do zero (ou dos dados do insumo): zera durante a renderização, sem efeito.
  const [abertoAntes, setAbertoAntes] = useState(false)
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto)
    if (aberto) {
      setNome(insumo?.nome ?? '')
      setGrupo(insumo?.grupo ?? '')
      setUnidade(insumo?.unidade ?? '')
      setFazendaId(
        insumo ? String(insumo.farmId) : fazendaInicial ? String(fazendaInicial) : '',
      )
      setMinimo(insumo?.minimo == null ? '' : String(insumo.minimo).replace('.', ','))
      setSaldoInicial('')
      setPrecoInicial('')
      setTentou(false)
      setErroApi(null)
    }
  }

  const edicao = insumo !== null
  const minimoLido = minimo.trim() === '' ? null : lerValor(minimo, true)
  const saldoLido = saldoInicial.trim() === '' ? null : lerValor(saldoInicial)
  const precoLido = precoInicial.trim() === '' ? null : lerValor(precoInicial, true)

  const erros = {
    fazenda: !edicao && fazendaId === '' ? 'Escolha a fazenda do depósito.' : undefined,
    nome: nome.trim() === '' ? 'Digite o nome do insumo.' : undefined,
    grupo: grupo === '' ? 'Escolha o grupo.' : undefined,
    unidade: !edicao && unidade === '' ? 'Escolha a unidade.' : undefined,
    minimo:
      minimoLido === undefined ? 'Digite um número, como 50 ou 12,5.' : undefined,
    saldo: saldoLido === undefined ? 'Digite uma quantidade maior que zero.' : undefined,
    preco:
      precoLido === undefined
        ? 'Digite o preço de cada unidade, como 3,50.'
        : saldoLido != null && precoLido === null
          ? 'Com saldo inicial, informe também o preço unitário.'
          : undefined,
  }
  const faltam = [erros.fazenda, erros.nome, erros.grupo, erros.unidade].filter(Boolean).length
  const invalido = Object.values(erros).some(Boolean) || (saldoLido == null) !== (precoLido == null)
  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : undefined)

  async function enviar() {
    setTentou(true)
    if (invalido || grupo === '') return
    setEnviando(true)
    setErroApi(null)
    try {
      const salvo = insumo
        ? await atualizarInsumo(insumo.id, {
            name: nome.trim(),
            category: grupo,
            minimumBalance: minimoLido ?? undefined,
          })
        : await criarInsumo({
            farmId: Number(fazendaId),
            name: nome.trim(),
            category: grupo,
            unit: unidade as UnidadeInsumo,
            minimumBalance: minimoLido ?? undefined,
            initialQuantity: saldoLido ?? undefined,
            initialUnitCost: precoLido ?? undefined,
          })
      await queryClient.invalidateQueries({ queryKey: ['insumos'] })
      await queryClient.invalidateQueries({ queryKey: ['insumo', salvo.id] })
      aoMudarAberto(false)
      aoSalvar(salvo)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar o insumo.',
      )
    } finally {
      setEnviando(false)
    }
  }

  const rotuloUnidade = unidade ? ROTULO_UNIDADE[unidade] : 'unidade'

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={edicao ? 'Editar insumo' : 'Cadastrar insumo'}
      rotuloPrincipal="Salvar insumo"
      aoEnviar={() => void enviar()}
      enviando={enviando}
      erro={erroApi}
      alterado={nome !== (insumo?.nome ?? '') || saldoInicial !== '' || (!edicao && grupo !== '')}
      oQueSePerde={edicao ? 'as alterações' : 'o cadastro'}
      faltam={tentou || !edicao ? faltam : 0}
      paraQue="salvar o insumo"
    >
      <div className="space-y-5">
        {!edicao && (
          <Campo id="insumo-fazenda" rotulo="Fazenda" erro={mostrar('fazenda')}>
            <Select value={fazendaId} onValueChange={setFazendaId}>
              <SelectTrigger id="insumo-fazenda" aria-label="Fazenda">
                <SelectValue placeholder="Selecione a fazenda do depósito" />
              </SelectTrigger>
              <SelectContent>
                {fazendas.map((fazenda) => (
                  <SelectItem key={fazenda.id} value={String(fazenda.id)}>
                    {fazenda.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}

        <Campo id="insumo-nome" rotulo="Nome" erro={mostrar('nome')}>
          <Input
            id="insumo-nome"
            value={nome}
            maxLength={120}
            invalid={!!mostrar('nome')}
            aria-describedby={mostrar('nome') ? 'erro-insumo-nome' : undefined}
            onChange={(e) => setNome(e.target.value)}
          />
        </Campo>

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id="insumo-grupo" rotulo="Grupo" erro={mostrar('grupo')}>
            <Select value={grupo} onValueChange={(v) => setGrupo(v as GrupoInsumo)}>
              <SelectTrigger id="insumo-grupo" aria-label="Grupo">
                <SelectValue placeholder="Selecione o grupo" />
              </SelectTrigger>
              <SelectContent>
                {GRUPOS_INSUMO.map((g) => (
                  <SelectItem key={g} value={g}>
                    {ROTULO_GRUPO[g]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>

          <Campo
            id="insumo-unidade"
            rotulo="Unidade"
            erro={mostrar('unidade')}
            dica={edicao ? 'A unidade não muda depois do cadastro.' : undefined}
          >
            <Select
              value={unidade}
              onValueChange={(v) => setUnidade(v as UnidadeInsumo)}
              disabled={edicao}
            >
              <SelectTrigger id="insumo-unidade" aria-label="Unidade">
                <SelectValue placeholder="Selecione a unidade" />
              </SelectTrigger>
              <SelectContent>
                {UNIDADES_INSUMO.map((u) => (
                  <SelectItem key={u} value={u}>
                    {ROTULO_UNIDADE[u]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        </div>

        <Campo
          id="insumo-minimo"
          rotulo={`Estoque mínimo (${rotuloUnidade})`}
          opcional
          erro={mostrar('minimo')}
          dica="Abaixo dele, o insumo aparece como “Abaixo do mínimo”."
        >
          <Input
            id="insumo-minimo"
            type="text"
            inputMode="decimal"
            value={minimo}
            invalid={!!mostrar('minimo')}
            aria-describedby={mostrar('minimo') ? 'erro-insumo-minimo' : 'dica-insumo-minimo'}
            onChange={(e) => setMinimo(e.target.value)}
          />
        </Campo>

        {!edicao && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo
              id="insumo-saldo"
              rotulo={`Saldo inicial (${rotuloUnidade})`}
              opcional
              erro={mostrar('saldo')}
            >
              <Input
                id="insumo-saldo"
                type="text"
                inputMode="decimal"
                value={saldoInicial}
                invalid={!!mostrar('saldo')}
                aria-describedby={mostrar('saldo') ? 'erro-insumo-saldo' : undefined}
                onChange={(e) => setSaldoInicial(e.target.value)}
              />
            </Campo>
            <Campo
              id="insumo-preco"
              rotulo={`Preço de cada ${rotuloUnidade} (R$)`}
              opcional
              erro={mostrar('preco')}
            >
              <Input
                id="insumo-preco"
                type="text"
                inputMode="decimal"
                value={precoInicial}
                invalid={!!mostrar('preco')}
                aria-describedby={mostrar('preco') ? 'erro-insumo-preco' : undefined}
                onChange={(e) => setPrecoInicial(e.target.value)}
              />
            </Campo>
          </div>
        )}
      </div>
    </ModalPadrao>
  )
}
