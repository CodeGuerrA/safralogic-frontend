import { useState, type SubmitEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { atualizarOperacao, listarOperacoesDaSafra } from '@/api/recursos'
import type { Ciclo, Operacao } from '@/api/tipos'
import { EstadoErro } from '@/components/EstadoErro'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Skeleton } from '@/components/ui/skeleton'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { custoParaEnviar, lerCusto, payloadDaOperacao } from '@/features/operacoes/custo'
import { invalidarOperacoes } from '@/features/operacoes/invalidarOperacoes'
import { formatarData, plural } from '@/lib/formatadores'

interface InformarCustoDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly safra: Ciclo
}

/**
 * Operações da safra que ainda estão sem custo, cada uma com o seu campo. Só operação
 * pendente aceita o custo aqui: o servidor não deixa editar a finalizada, e quem
 * finaliza informa o custo na própria finalização.
 */
export function InformarCustoDialog({
  aberto,
  aoMudarAberto,
  safra,
}: InformarCustoDialogProps) {
  const queryClient = useQueryClient()
  const operacoes = useQuery({
    queryKey: ['operacoes-da-safra', safra.id],
    queryFn: () => listarOperacoesDaSafra(safra.id),
    enabled: aberto,
  })
  const [campos, setCampos] = useState<Record<number, string>>({})
  const [erros, setErros] = useState<Record<number, string>>({})
  const [erroApi, setErroApi] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [chave, setChave] = useState('')
  const chaveAtual = `${aberto}-${safra.id}`
  if (chave !== chaveAtual) {
    setChave(chaveAtual)
    if (aberto) {
      setCampos({})
      setErros({})
      setErroApi(null)
    }
  }

  const semCusto = (operacoes.data ?? []).filter((o) => o.custo == null)
  const editaveis = semCusto.filter((o) => o.status === 'PENDING')
  const finalizadas = semCusto.filter((o) => o.status === 'COMPLETED')
  const preenchidos = editaveis.filter((o) => (campos[o.id] ?? '').trim() !== '')

  function mudar(id: number, valor: string) {
    setCampos((atuais) => ({ ...atuais, [id]: valor }))
    setErros((atuais) => ({ ...atuais, [id]: '' }))
  }

  async function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    const novos: Record<number, string> = {}
    const aEnviar: { operacao: Operacao; valor: number }[] = []
    for (const o of preenchidos) {
      const leitura = lerCusto(campos[o.id] ?? '')
      if (leitura.tipo === 'erro') novos[o.id] = leitura.mensagem
      else if (leitura.tipo === 'valor')
        aEnviar.push({ operacao: o, valor: leitura.valor })
    }
    setErros(novos)
    if (Object.keys(novos).length > 0) {
      const primeiro = Object.keys(novos)[0]
      document.getElementById(`custo-operacao-${primeiro}`)?.focus()
      return
    }
    if (aEnviar.length === 0) {
      setErroApi('Digite o custo de pelo menos uma operação.')
      return
    }
    setEnviando(true)
    setErroApi(null)
    let salvos = 0
    try {
      for (const { operacao, valor } of aEnviar) {
        await atualizarOperacao(
          operacao.id,
          payloadDaOperacao(
            operacao,
            custoParaEnviar({ tipo: 'valor', valor }, operacao.custo),
          ),
        )
        salvos += 1
      }
      await invalidarOperacoes(queryClient)
      aoMudarAberto(false)
      toast.success(salvos === 1 ? 'Custo salvo' : `Custo de ${salvos} operações salvo`)
    } catch (error) {
      // As que já foram ficam salvas; a lista recarrega e mostra só as que faltam.
      await invalidarOperacoes(queryClient)
      setErroApi(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível salvar o custo. Tente de novo.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Informar custo das operações"
      descricao={safra.name}
      rotuloPrincipal="Salvar custos"
      aoEnviar={enviar}
      enviando={enviando}
      desabilitado={editaveis.length === 0}
      erro={erroApi}
      alterado={preenchidos.length > 0}
      oQueSePerde="os custos digitados"
      faltam={preenchidos.length === 0 ? 1 : 0}
      paraQue="salvar os custos"
      largura="larga"
    >
      <p className="text-corpo text-muted-foreground">
        Digite o que cada operação custou em reais: serviço, combustível, mão de obra e
        máquina. Os insumos baixados do estoque com preço já entram sozinhos, não digite
        de novo. Deixe em branco o que ainda não souber.
      </p>

      {operacoes.isError ? (
        <EstadoErro
          titulo="Não deu para carregar as operações da safra"
          erro={operacoes.error}
          aoTentarDeNovo={() => void operacoes.refetch()}
        />
      ) : operacoes.isPending ? (
        <div role="status" aria-label="Carregando as operações" className="space-y-3">
          {['a', 'b', 'c'].map((k) => (
            <Skeleton key={k} className="h-11 w-full" />
          ))}
        </div>
      ) : semCusto.length === 0 ? (
        <p className="text-corpo font-medium">
          Todas as operações da safra já têm custo.
        </p>
      ) : (
        <>
          {editaveis.length > 0 && (
            <ul className="divide-border divide-y">
              {editaveis.map((o) => {
                const tipo = APARENCIA_OPERACAO[o.type]
                const id = `custo-operacao-${o.id}`
                return (
                  <li
                    key={o.id}
                    className="grid gap-x-4 gap-y-2 py-3 first:pt-0 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-start"
                  >
                    <div className="min-w-0">
                      <Label htmlFor={id}>
                        {tipo.rotulo}, {formatarData(o.date)}
                      </Label>
                      <p className="text-meta text-muted-foreground">
                        {o.produto ?? 'Sem produto'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <Input
                        id={id}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off" // design-ok: valor em reais, não há o que o navegador preencher
                        placeholder="R$ 0,00"
                        value={campos[o.id] ?? ''}
                        onChange={(e) => mudar(o.id, e.target.value)}
                        invalid={!!erros[o.id]}
                        aria-describedby={erros[o.id] ? `erro-${id}` : undefined}
                      />
                      {erros[o.id] && (
                        <p
                          id={`erro-${id}`}
                          role="alert"
                          className="text-meta text-destructive-strong font-medium"
                        >
                          {erros[o.id]}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {finalizadas.length > 0 && (
            <div className="border-border space-y-2 border-t pt-4 first:border-t-0 first:pt-0">
              <h3 className="text-corpo font-semibold">
                {finalizadas.length}{' '}
                {plural(
                  finalizadas.length,
                  'operação finalizada',
                  'operações finalizadas',
                )}{' '}
                sem custo
              </h3>
              <p className="text-meta text-muted-foreground">
                Operação finalizada não aceita edição. Na aba Operações do talhão, reabra,
                informe o custo e finalize de novo.
              </p>
              <ul className="space-y-1">
                {finalizadas.map((o) => (
                  <li key={o.id} className="text-corpo">
                    {APARENCIA_OPERACAO[o.type].rotulo}, {formatarData(o.date)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </ModalPadrao>
  )
}
