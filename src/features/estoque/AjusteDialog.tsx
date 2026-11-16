import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { ajustarEstoque } from '@/api/recursos'
import { ROTULO_UNIDADE, type Insumo } from '@/api/tipos'
import { formatarQuantidade } from '@/lib/formatadores'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Campo } from './Campo'
import { lerValor } from './numero'

interface AjusteDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly insumo: Insumo
  readonly aoSalvar: () => void
}

/** Leva o saldo ao valor contado no inventário; a diferença vira um lançamento com o motivo. */
export function AjusteDialog({ aberto, aoMudarAberto, insumo, aoSalvar }: AjusteDialogProps) {
  const queryClient = useQueryClient()
  const [contado, setContado] = useState('')
  const [motivo, setMotivo] = useState('')
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  const [abertoAntes, setAbertoAntes] = useState(false)
  if (aberto !== abertoAntes) {
    setAbertoAntes(aberto)
    if (aberto) {
      setContado('')
      setMotivo('')
      setTentou(false)
      setErroApi(null)
    }
  }

  const unidade = ROTULO_UNIDADE[insumo.unidade]
  const contadoLido = lerValor(contado, true)
  const diferenca = contadoLido === undefined ? undefined : contadoLido - insumo.saldo
  const erros = {
    contado: contadoLido === undefined ? 'Digite o saldo contado, como 120 ou 12,5.' : undefined,
    igual:
      diferenca !== undefined && Math.abs(diferenca) < 0.0005
        ? 'O saldo contado é igual ao saldo do estoque; não há o que ajustar.'
        : undefined,
    motivo: motivo.trim() === '' ? 'Diga o motivo do ajuste.' : undefined,
  }
  const faltam = [erros.contado ?? erros.igual, erros.motivo].filter(Boolean).length
  const mostrar = (campo: keyof typeof erros) => (tentou ? erros[campo] : undefined)

  async function enviar() {
    setTentou(true)
    if (faltam > 0 || contadoLido === undefined) return
    setEnviando(true)
    setErroApi(null)
    try {
      await ajustarEstoque(insumo.id, { countedBalance: contadoLido, reason: motivo.trim() })
      await queryClient.invalidateQueries({ queryKey: ['insumos'] })
      await queryClient.invalidateQueries({ queryKey: ['insumo', insumo.id] })
      await queryClient.invalidateQueries({ queryKey: ['lancamentos', insumo.id] })
      aoMudarAberto(false)
      aoSalvar()
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível ajustar o estoque.',
      )
    } finally {
      setEnviando(false)
    }
  }

  const dicaDiferenca =
    diferenca === undefined || Math.abs(diferenca) < 0.0005
      ? 'O que você contou no depósito, não a diferença.'
      : `O estoque ${diferenca > 0 ? 'ganha' : 'perde'} ${formatarQuantidade(Math.abs(diferenca))} ${unidade}.`

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Ajustar estoque"
      rotuloPrincipal="Registrar ajuste"
      aoEnviar={() => void enviar()}
      enviando={enviando}
      erro={erroApi}
      alterado={contado !== '' || motivo !== ''}
      oQueSePerde="o ajuste"
      faltam={faltam}
      paraQue="registrar o ajuste"
      resumo={{
        titulo: 'Resumo do ajuste',
        linhas: [
          { rotulo: 'Insumo', valor: insumo.nome, vazio: '' },
          {
            rotulo: 'Saldo no sistema',
            valor: `${formatarQuantidade(insumo.saldo)} ${unidade}`,
            vazio: '',
          },
          {
            rotulo: 'Saldo contado',
            valor: contadoLido == null ? undefined : `${formatarQuantidade(contadoLido)} ${unidade}`,
            vazio: 'Digite o que contou',
          },
          {
            rotulo: 'Diferença',
            valor:
              diferenca === undefined || Math.abs(diferenca) < 0.0005
                ? undefined
                : `${diferenca > 0 ? '+' : '-'}${formatarQuantidade(Math.abs(diferenca))} ${unidade}`,
            vazio: 'Sem diferença ainda',
          },
          { rotulo: 'Motivo', valor: motivo.trim(), vazio: 'Diga o motivo' },
        ],
      }}
    >
      <FormSection
        number={1}
        title="Quanto você contou"
        description="O saldo contado no depósito; a diferença para o sistema vira um lançamento."
      >
        <Campo
          id="ajuste-contado"
          rotulo={`Saldo contado (${unidade})`}
          erro={mostrar('contado') ?? mostrar('igual')}
          dica={dicaDiferenca}
        >
          <Input
            id="ajuste-contado"
            type="text"
            inputMode="decimal"
            value={contado}
            invalid={!!(mostrar('contado') ?? mostrar('igual'))}
            aria-describedby={
              mostrar('contado') ?? mostrar('igual') ? 'erro-ajuste-contado' : 'dica-ajuste-contado'
            }
            onChange={(e) => setContado(e.target.value)}
          />
        </Campo>
      </FormSection>

      <FormSection
        number={2}
        title="Por que ajustar"
        description="O motivo fica no extrato do insumo, junto da diferença."
      >
        <Campo id="ajuste-motivo" rotulo="Motivo" erro={mostrar('motivo')}>
          <Input
            id="ajuste-motivo"
            value={motivo}
            maxLength={255}
            invalid={!!mostrar('motivo')}
            aria-describedby={mostrar('motivo') ? 'erro-ajuste-motivo' : undefined}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </Campo>
      </FormSection>
    </ModalPadrao>
  )
}
