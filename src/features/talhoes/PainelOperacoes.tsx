import { toast } from 'sonner'
import type { Ciclo, Operacao } from '@/api/tipos'
import { useCrudDialogs } from '@/hooks/useCrudDialogs'
import { TabelaDados } from '@/components/TabelaDados'
import { AcoesLinha } from '@/components/AcoesLinha'
import { Button } from '@/components/ui/button'
import { BotaoDaSecao, Secao, type AcaoDaSecao } from '@/components/Secao'
import { EstadoErro } from '@/components/EstadoErro'
import {
  COLUNAS_DE_OPERACAO,
  descricaoDaOperacao,
} from '@/features/operacoes/colunasDeOperacao'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'
import { ExcluirOperacaoDialog } from '@/features/operacoes/ExcluirOperacaoDialog'
import { useSituacaoOperacao } from '@/features/operacoes/useSituacaoOperacao'
import { useOperacoesDoTalhao } from './useOperacoesDoTalhao'

interface PainelOperacoesProps {
  readonly talhaoId: number
  /** Na aba própria: o título fica com a aba e a ação da seção vira a principal (verde). */
  readonly emAba?: boolean
  /** A safra escolhida no seletor: a lista mostra só o que é dela. Sem safra, as do talhão. */
  readonly safra?: Ciclo | null
}

export function PainelOperacoes({
  talhaoId,
  emAba = false,
  safra = null,
}: PainelOperacoesProps) {
  const { operacoes, operacoesDoTalhao, cicloAtivoId, filtros, ordenacoes } =
    useOperacoesDoTalhao(talhaoId, safra)

  const {
    formAberto,
    itemForm,
    aoMudarFormAberto,
    abrirCriar,
    abrirEditar,
    itemExclusao,
    abrirExclusao,
    aoMudarExclusaoAberta,
  } = useCrudDialogs<Operacao>()
  const situacao = useSituacaoOperacao()

  const agendar: AcaoDaSecao = {
    rotulo: 'Agendar operação',
    aoClicar: abrirCriar,
    principal: emAba,
  }

  // Na aba, o botão vai para a linha da busca: uma faixa de controles só.
  return (
    <Secao
      titulo="Operações"
      tituloOculto={emAba}
      contagem={operacoes.isPending ? undefined : operacoesDoTalhao.length}
      acao={emAba ? undefined : agendar}
    >
      {operacoes.isError ? (
        <EstadoErro
          titulo="Não deu para carregar as operações"
          erro={operacoes.error}
          aoTentarDeNovo={() => void operacoes.refetch()}
        />
      ) : (
        <TabelaDados
          dados={operacoesDoTalhao}
          colunas={COLUNAS_DE_OPERACAO}
          carregando={operacoes.isPending}
          placeholderBusca="Buscar por tipo ou data"
          chaveUrl="op"
          filtros={filtros}
          ordenacoes={ordenacoes}
          substantivo={{ feminino: true, singular: 'operação', plural: 'operações' }}
          ferramentas={emAba && <BotaoDaSecao acao={agendar} />}
          acoes={(op) => (
            <AcoesLinha
              descricao={descricaoDaOperacao(op)}
              // Finalizada é só leitura: para corrigir, reabre (o backend recusa editar).
              aoEditar={op.status === 'PENDING' ? () => abrirEditar(op) : undefined}
              aoExcluir={() => abrirExclusao(op)}
              acaoExtra={
                op.status === 'PENDING'
                  ? {
                      rotulo: 'Finalizar',
                      aoSelecionar: () => situacao.pedir(op, 'finalizar'),
                    }
                  : {
                      rotulo: 'Reabrir operação',
                      aoSelecionar: () => situacao.pedir(op, 'reabrir'),
                    }
              }
            />
          )}
          vazio={{
            titulo: 'Nenhuma operação registrada',
            descricao: 'Plantio, pulverização, adubação, colheita e calagem entram aqui.',
            // Na aba, o botão verde do topo já agenda: o vazio não repete a ação.
            acao: emAba ? undefined : (
              <Button variant="secondary" onClick={abrirCriar}>
                Agendar a primeira operação
              </Button>
            ),
          }}
        />
      )}

      <OperacaoFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        operacao={itemForm}
        fieldId={talhaoId}
        cicloAtivoId={cicloAtivoId}
        aoSalvar={(op) =>
          toast.success('Operação salva', {
            description: APARENCIA_OPERACAO[op.type].rotulo,
          })
        }
      />

      <ExcluirOperacaoDialog
        operacao={itemExclusao}
        aoFechar={() => aoMudarExclusaoAberta(false)}
      />

      {situacao.dialogo}
    </Secao>
  )
}
