import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { registrarEntrada } from '@/api/recursos'
import { ROTULO_UNIDADE, type Insumo } from '@/api/tipos'
import { hojeIso } from '@/lib/datas'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Campo } from './Campo'
import { lerValor } from './numero'

interface EntradaDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly insumo: Insumo
  readonly aoSalvar: () => void
}

/** Registra uma compra: soma ao saldo e refaz o custo médio ponderado. */
export function EntradaDialog({ aberto, aoMudarAberto, insumo, aoSalvar }: EntradaDialogProps) {
  const queryClient = useQueryClient()
  const [quantidade, setQuantidade] = useState('')
  const [preco, setPreco] = useState('')
  const [data, setData] = useState(hojeIso())
  const [observacao, setObservacao] = useState('')
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  const [abertoAntes, setAbertoAntes] = useState(false)
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto)
    if (aberto) {
      setQuantidade('')
      setPreco('')
      setData(hojeIso())
      setObservacao('')
      setTentou(false)
      setErroApi(null)
    }
  }

  const unidade = ROTULO_UNIDADE[insumo.unidade]
  const quantidadeLida = lerValor(quantidade)
  const precoLido = lerValor(preco, true)
  const erros = {
    quantidade: quantidadeLida === undefined ? 'Digite a quantidade comprada.' : undefined,
    preco: precoLido === undefined ? `Digite o preço de cada ${unidade}.` : undefined,
    data:
      data === '' || data > hojeIso() ? 'Escolha a data da compra, até hoje.' : undefined,
  }
  const faltam = Object.values(erros).filter(Boolean).length
  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : undefined)

  async function enviar() {
    setTentou(true)
    if (faltam > 0 || quantidadeLida === undefined || precoLido === undefined) return
    setEnviando(true)
    setErroApi(null)
    try {
      await registrarEntrada(insumo.id, {
        quantity: quantidadeLida,
        unitCost: precoLido,
        date: data,
        note: observacao.trim() || undefined,
      })
      await queryClient.invalidateQueries({ queryKey: ['insumos'] })
      await queryClient.invalidateQueries({ queryKey: ['insumo', insumo.id] })
      await queryClient.invalidateQueries({ queryKey: ['lancamentos', insumo.id] })
      aoMudarAberto(false)
      aoSalvar()
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível registrar a entrada.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Registrar entrada"
      rotuloPrincipal="Registrar entrada"
      aoEnviar={() => void enviar()}
      enviando={enviando}
      erro={erroApi}
      alterado={quantidade !== '' || preco !== '' || observacao !== ''}
      oQueSePerde="a entrada"
      faltam={faltam}
      paraQue="registrar a entrada"
      resumo={{
        titulo: 'Resumo da entrada',
        linhas: [
          { rotulo: 'Insumo', valor: insumo.nome, vazio: '' },
          {
            rotulo: 'Quantidade',
            valor:
              quantidadeLida == null ? undefined : `${quantidadeLida.toLocaleString('pt-BR')} ${unidade}`,
            vazio: 'Digite a quantidade comprada',
          },
          {
            rotulo: `Preço de cada ${unidade}`,
            valor:
              precoLido == null
                ? undefined
                : precoLido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            vazio: 'Digite o preço',
          },
          {
            rotulo: 'Data da compra',
            valor: data && data <= hojeIso() ? data.split('-').reverse().join('/') : undefined,
            vazio: 'Escolha a data',
          },
          { rotulo: 'Observação', valor: observacao.trim(), vazio: 'Sem observação' },
        ],
      }}
    >
      <FormSection
        number={1}
        title="O que entrou"
        description="Quanto chegou e quanto custou cada unidade; o custo médio do insumo é refeito com isso."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            id="entrada-quantidade"
            rotulo={`Quantidade (${unidade})`}
            erro={mostrar('quantidade')}
          >
            <Input
              id="entrada-quantidade"
              type="text"
              inputMode="decimal"
              value={quantidade}
              invalid={!!mostrar('quantidade')}
              aria-describedby={mostrar('quantidade') ? 'erro-entrada-quantidade' : undefined}
              onChange={(e) => setQuantidade(e.target.value)}
            />
          </Campo>
          <Campo
            id="entrada-preco"
            rotulo={`Preço de cada ${unidade} (R$)`}
            erro={mostrar('preco')}
          >
            <Input
              id="entrada-preco"
              type="text"
              inputMode="decimal"
              value={preco}
              invalid={!!mostrar('preco')}
              aria-describedby={mostrar('preco') ? 'erro-entrada-preco' : undefined}
              onChange={(e) => setPreco(e.target.value)}
            />
          </Campo>
        </div>
      </FormSection>

      <FormSection number={2} title="Quando comprou" description="A data da compra, até hoje.">
        <Campo id="entrada-data" rotulo="Data da compra" erro={mostrar('data')}>
          <Input
            id="entrada-data"
            type="date"
            max={hojeIso()}
            value={data}
            invalid={!!mostrar('data')}
            aria-describedby={mostrar('data') ? 'erro-entrada-data' : undefined}
            onChange={(e) => setData(e.target.value)}
          />
        </Campo>
      </FormSection>

      <FormSection
        number={3}
        title="Alguma observação"
        description="Nota fiscal, fornecedor ou qualquer detalhe que ajude a lembrar."
        optional
      >
        <Campo id="entrada-observacao" rotulo="Observação" opcional>
          <Input
            id="entrada-observacao"
            value={observacao}
            maxLength={255}
            onChange={(e) => setObservacao(e.target.value)}
          />
        </Campo>
      </FormSection>
    </ModalPadrao>
  )
}
