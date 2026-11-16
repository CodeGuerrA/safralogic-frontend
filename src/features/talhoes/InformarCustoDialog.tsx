import { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import {
  TAMANHO_DA_PAGINA_DE_CUSTO,
  informarCustoDaOperacao,
  listarOperacoesSemCusto,
} from '@/api/recursos'
import type { Ciclo, Operacao } from '@/api/tipos'
import { EstadoErro } from '@/components/EstadoErro'
import { Paginacao } from '@/components/Paginacao'
import { Button } from '@/components/ui/button'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Skeleton } from '@/components/ui/skeleton'
import { lerCusto } from '@/features/operacoes/custo'
import { invalidarOperacoes } from '@/features/operacoes/invalidarOperacoes'
import { LinhaDeCustoPendente } from './LinhaDeCustoPendente'

interface InformarCustoDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly safra: Ciclo
}

/** Código que o servidor manda quando a safra já foi encerrada. */
const SAFRA_ENCERRADA = 'OPERATION_COST_CYCLE_COMPLETED'
const MENSAGEM_SAFRA_ENCERRADA =
  'Safra encerrada: o custo não muda depois do encerramento.'
/** Tempo da saída da linha salva; sem movimento para quem pede menos movimento. */
const SAIDA_MS = 150

const codigoDoErro = (erro: unknown): string | undefined =>
  erro instanceof ApiError && typeof erro.details === 'object' && erro.details !== null
    ? (erro.details as { code?: string }).code
    : undefined

const pedeMenosMovimento = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Depois que a linha sai, o foco vai para o campo vizinho: sem isso ele cai no começo do diálogo. */
const focarDepois = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus())

const esperar = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function comMarca(
  conjunto: ReadonlySet<number>,
  id: number,
  presente: boolean,
): ReadonlySet<number> {
  const novo = new Set(conjunto)
  if (presente) novo.add(id)
  else novo.delete(id)
  return novo
}

/**
 * As operações ativas da safra que ainda estão sem custo, vinte por página, cada uma com o seu
 * campo e o seu botão Salvar. A linha salva sai da lista e o resultado da safra se recalcula.
 * Vale também para operação finalizada: o servidor troca só o custo, sem reabrir nada.
 */
export function InformarCustoDialog({
  aberto,
  aoMudarAberto,
  safra,
}: InformarCustoDialogProps) {
  const queryClient = useQueryClient()
  const [pagina, setPagina] = useState(0)
  const [campos, setCampos] = useState<Record<number, string>>({})
  const [erros, setErros] = useState<Record<number, string>>({})
  const [salvando, setSalvando] = useState<ReadonlySet<number>>(new Set())
  const [saindo, setSaindo] = useState<ReadonlySet<number>>(new Set())
  const [encerrada, setEncerrada] = useState(false)

  const lista = useQuery({
    queryKey: ['operacoes-da-safra', safra.id, 'sem-custo', pagina],
    queryFn: () => listarOperacoesSemCusto(safra.id, pagina),
    enabled: aberto,
    placeholderData: keepPreviousData,
  })
  const itens = lista.data?.itens ?? []
  const total = lista.data?.totalItens ?? 0
  const totalPaginas = lista.data?.totalPaginas ?? 0

  // Ao abrir de novo, começa limpo: o que foi digitado e não salvo não volta.
  const [chave, setChave] = useState('')
  const chaveAtual = `${aberto}-${safra.id}`
  if (chave !== chaveAtual) {
    setChave(chaveAtual)
    if (aberto) {
      setPagina(0)
      setCampos({})
      setErros({})
      setSaindo(new Set())
      setEncerrada(false)
    }
  }

  // Salvou a última linha de uma página que não é a primeira: volta uma página.
  if (lista.data && itens.length === 0 && pagina > 0 && !lista.isFetching) {
    setPagina(pagina - 1)
  }

  const digitados = Object.values(campos).filter((v) => v.trim() !== '').length

  function conferir(id: number) {
    const leitura = lerCusto(campos[id] ?? '')
    if (leitura.tipo === 'erro')
      setErros((atuais) => ({ ...atuais, [id]: leitura.mensagem }))
  }

  function mudar(id: number, valor: string) {
    setCampos((atuais) => ({ ...atuais, [id]: valor }))
    setErros((atuais) => ({ ...atuais, [id]: '' }))
  }

  async function salvar(operacao: Operacao) {
    const posicao = itens.findIndex((o) => o.id === operacao.id)
    const vizinha = itens[posicao + 1] ?? itens[posicao - 1]
    const leitura = lerCusto(campos[operacao.id] ?? '')
    if (leitura.tipo !== 'valor') {
      focarDepois(`custo-operacao-${operacao.id}`)
      setErros((atuais) => ({
        ...atuais,
        [operacao.id]:
          leitura.tipo === 'erro' ? leitura.mensagem : 'Digite o custo em reais.',
      }))
      return
    }
    setSalvando((atuais) => comMarca(atuais, operacao.id, true))
    try {
      await informarCustoDaOperacao(operacao.id, leitura.valor)
      setSaindo((atuais) => comMarca(atuais, operacao.id, true))
      setCampos((atuais) => {
        const resto = { ...atuais }
        delete resto[operacao.id]
        return resto
      })
      if (!pedeMenosMovimento()) await esperar(SAIDA_MS)
      await invalidarOperacoes(queryClient)
      toast.success('Custo salvo')
      focarDepois(vizinha ? `custo-operacao-${vizinha.id}` : 'custo-voltar')
    } catch (error) {
      if (codigoDoErro(error) === SAFRA_ENCERRADA) setEncerrada(true)
      else
        setErros((atuais) => ({
          ...atuais,
          [operacao.id]:
            error instanceof ApiError
              ? error.message
              : 'Não foi possível salvar o custo. Tente de novo.',
        }))
    } finally {
      setSalvando((atuais) => comMarca(atuais, operacao.id, false))
    }
  }

  const primeiro = pagina * TAMANHO_DA_PAGINA_DE_CUSTO + 1
  const ultimo = pagina * TAMANHO_DA_PAGINA_DE_CUSTO + itens.length

  return (
    <ModalPadrao
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo="Informar custo das operações"
      descricao={safra.name}
      alterado={digitados > 0}
      oQueSePerde="os custos digitados"
      largura="larga"
    >
      {encerrada ? (
        <p role="alert" className="text-corpo text-destructive-strong font-medium">
          {MENSAGEM_SAFRA_ENCERRADA}
        </p>
      ) : (
        <p className="text-corpo text-muted-foreground">
          Digite o que cada operação custou em reais: serviço, combustível, mão de obra e
          máquina. Os insumos baixados do estoque com preço já entram sozinhos, não digite
          de novo.
        </p>
      )}

      {lista.isError ? (
        <EstadoErro
          titulo="Não deu para carregar as operações sem custo"
          erro={lista.error}
          aoTentarDeNovo={() => void lista.refetch()}
        />
      ) : lista.isPending ? (
        <div role="status" aria-label="Carregando as operações" className="space-y-4">
          {['a', 'b', 'c'].map((k) => (
            <div key={k} className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-11 w-full max-w-sm" />
            </div>
          ))}
        </div>
      ) : itens.length === 0 ? (
        <div className="space-y-3">
          <p role="status" className="text-corpo font-medium">
            Todas as operações têm custo.
          </p>
          <Button
            id="custo-voltar"
            variant="secondary"
            onClick={() => aoMudarAberto(false)}
          >
            Voltar ao resultado da safra
          </Button>
        </div>
      ) : (
        <>
          <ul className="divide-border divide-y" aria-busy={lista.isPlaceholderData}>
            {itens.map((o) => (
              <LinhaDeCustoPendente
                key={o.id}
                operacao={o}
                valor={campos[o.id] ?? ''}
                erro={erros[o.id]}
                salvando={salvando.has(o.id)}
                saindo={saindo.has(o.id)}
                travada={encerrada}
                aoMudar={(valor) => mudar(o.id, valor)}
                aoSair={() => conferir(o.id)}
                aoSalvar={() => void salvar(o)}
              />
            ))}
          </ul>
          {totalPaginas > 1 ? (
            <Paginacao
              pagina={pagina}
              totalPaginas={totalPaginas}
              resumo={`mostrando ${primeiro}–${ultimo} de ${total}`}
              aoAnterior={() => setPagina((p) => Math.max(0, p - 1))}
              aoProxima={() => setPagina((p) => p + 1)}
            />
          ) : (
            <p className="text-meta text-muted-foreground">
              Mostrando {primeiro}–{ultimo} de {total}
            </p>
          )}
        </>
      )}
    </ModalPadrao>
  )
}
