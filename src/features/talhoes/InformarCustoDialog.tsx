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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Skeleton } from '@/components/ui/skeleton'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { lerCusto } from '@/features/operacoes/custo'
import { invalidarOperacoes } from '@/features/operacoes/invalidarOperacoes'
import { formatarData } from '@/lib/formatadores'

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
            {itens.map((o) => {
              const tipo = APARENCIA_OPERACAO[o.type]
              const id = `custo-operacao-${o.id}`
              const tituloId = `titulo-${id}`
              const erro = erros[o.id]
              return (
                <li
                  key={o.id}
                  className={`space-y-2 py-4 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] first:pt-0 motion-reduce:transition-none ${
                    saindo.has(o.id) ? 'translate-x-2 opacity-0' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      id={tituloId}
                      className="text-corpo font-medium [overflow-wrap:anywhere]"
                    >
                      {tipo.rotulo}, {formatarData(o.date)}
                      {o.status === 'COMPLETED' && (
                        <span className="text-meta text-muted-foreground font-normal">
                          {' '}
                          (finalizada)
                        </span>
                      )}
                    </p>
                    <p className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
                      {o.produto ?? 'Sem produto'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label id={`rotulo-${id}`} htmlFor={id}>
                      Custo da operação (R$)
                    </Label>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                      <Input
                        id={id}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off" // design-ok: valor em reais, não há o que o navegador preencher
                        placeholder="R$ 0,00"
                        className="text-base tabular-nums sm:max-w-48 sm:text-sm"
                        aria-labelledby={`${tituloId} rotulo-${id}`}
                        value={campos[o.id] ?? ''}
                        disabled={encerrada || salvando.has(o.id)}
                        onChange={(e) => mudar(o.id, e.target.value)}
                        onBlur={() => conferir(o.id)}
                        enterKeyHint="done"

                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            void salvar(o)
                          }
                        }}
                        invalid={!!erro}
                        aria-describedby={erro ? `erro-${id}` : undefined}
                      />
                      {!encerrada && (
                        <Button
                          variant="secondary"
                          className="max-lg:h-11"
                          loading={salvando.has(o.id)}
                          aria-label={`Salvar custo, ${tipo.rotulo} de ${formatarData(o.date)}`}
                          onClick={() => void salvar(o)}
                        >
                          Salvar
                        </Button>
                      )}
                    </div>
                    {erro && (
                      <p
                        id={`erro-${id}`}
                        role="alert"
                        className="text-meta text-destructive-strong font-medium [overflow-wrap:anywhere]"
                      >
                        {erro}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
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
