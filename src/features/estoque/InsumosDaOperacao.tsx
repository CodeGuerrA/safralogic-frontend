import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import { listarInsumos } from '@/api/recursos'
import { ROTULO_UNIDADE } from '@/api/tipos'
import { formatarMoeda, formatarQuantidade } from '@/lib/formatadores'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { lerValor } from './numero'
import { faltaDaLinha, type LinhaDeInsumo } from './useInsumosDaOperacao'

interface InsumosDaOperacaoProps {
  readonly linhas: readonly LinhaDeInsumo[]
  readonly aoMudar: (linhas: LinhaDeInsumo[]) => void
  /** Fazenda do talhão da operação; o estoque é dela. Nulo enquanto não se escolhe o talhão. */
  readonly fazendaId: number | null
  readonly carregando?: boolean
}

/**
 * "Insumos usados" da operação: escolhe do estoque da fazenda e diz quanto. O saldo
 * e o aviso de falta aparecem em texto; a baixa só acontece ao finalizar.
 */
export function InsumosDaOperacao({
  linhas,
  aoMudar,
  fazendaId,
  carregando = false,
}: InsumosDaOperacaoProps) {
  const [busca, setBusca] = useState('')
  const estoque = useQuery({
    queryKey: ['insumos', fazendaId ?? undefined, busca.trim(), false, 0],
    queryFn: () => listarInsumos({ fazendaId: fazendaId!, busca }),
    enabled: fazendaId !== null,
  })

  if (fazendaId === null) {
    return (
      <p className="text-corpo text-muted-foreground">
        Escolha o talhão para ver o estoque da fazenda dele.
      </p>
    )
  }
  if (carregando) return <Skeleton className="h-16 w-full" />

  const usados = new Set(linhas.map((l) => l.insumoId))
  const disponiveis = (estoque.data?.itens ?? []).filter((i) => !usados.has(i.id))
  const temMais = (estoque.data?.totalItens ?? 0) > (estoque.data?.itens.length ?? 0)
  const semEstoque =
    estoque.data && estoque.data.totalItens === 0 && busca.trim() === '' && linhas.length === 0

  function adicionar(valor: string) {
    const insumo = estoque.data?.itens.find((i) => String(i.id) === valor)
    if (!insumo) return
    aoMudar([
      ...linhas,
      {
        insumoId: insumo.id,
        nome: insumo.nome,
        unidade: insumo.unidade,
        quantidade: '',
        saldo: insumo.saldo,
        custoUnitario: insumo.custoMedio,
      },
    ])
  }

  const custoPrevisto = linhas.reduce((soma, l) => {
    const quantidade = lerValor(l.quantidade)
    return quantidade === undefined ? soma : soma + quantidade * l.custoUnitario
  }, 0)

  return (
    <div className="space-y-4">
      {linhas.length > 0 && (
        <ul className="divide-border divide-y">
          {linhas.map((linha, indice) => {
            const falta = faltaDaLinha(linha)
            const unidade = linha.unidade ? ROTULO_UNIDADE[linha.unidade] : ''
            const idCampo = `insumo-op-${linha.insumoId}`
            const vazia = linha.quantidade.trim() === ''
            const invalida = !vazia && lerValor(linha.quantidade) === undefined
            return (
              <li key={linha.insumoId} className="space-y-2 py-3 first:pt-0">
                <div className="flex items-end gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <Label htmlFor={idCampo}>
                      {linha.nome}
                      {unidade && (
                        <span className="text-muted-foreground font-normal"> ({unidade})</span>
                      )}
                    </Label>
                    <Input
                      id={idCampo}
                      type="text"
                      inputMode="decimal"
                      value={linha.quantidade}
                      invalid={invalida}
                      aria-describedby={`${idCampo}-info`}
                      onChange={(e) =>
                        aoMudar(
                          linhas.map((l, i) =>
                            i === indice ? { ...l, quantidade: e.target.value } : l,
                          ),
                        )
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label={`Remover ${linha.nome}`}
                    onClick={() => aoMudar(linhas.filter((_, i) => i !== indice))}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
                <p
                  id={`${idCampo}-info`}
                  className={
                    falta > 0
                      ? 'text-meta text-warning-strong font-medium'
                      : invalida
                        ? 'text-meta text-destructive-strong font-medium'
                        : 'text-meta text-muted-foreground'
                  }
                >
                  {vazia
                    ? 'Digite a quantidade usada.'
                    : invalida
                    ? 'Digite uma quantidade maior que zero, como 12 ou 2,5.'
                    : falta > 0
                      ? `Saldo insuficiente: há ${formatarQuantidade(linha.saldo ?? 0)} ${unidade} e faltam ${formatarQuantidade(falta)} ${unidade} para finalizar.`
                      : linha.saldo === null
                        ? 'Insumo que já não está no estoque.'
                        : `Saldo no estoque: ${formatarQuantidade(linha.saldo)} ${unidade}.`}
                </p>
              </li>
            )
          })}
        </ul>
      )}

      {semEstoque ? (
        <p className="text-corpo text-muted-foreground">
          Esta fazenda ainda não tem insumo no estoque. Cadastre em Estoque para a operação
          baixar o saldo sozinha.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {(temMais || busca !== '') && (
            <div className="space-y-2">
              <Label htmlFor="insumo-op-busca">Buscar no estoque</Label>
              <Input
                id="insumo-op-busca"
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="insumo-op-adicionar">Adicionar insumo</Label>
            <Select value="" onValueChange={adicionar}>
              <SelectTrigger id="insumo-op-adicionar" aria-label="Adicionar insumo">
                <SelectValue
                  placeholder={
                    disponiveis.length === 0 ? 'Nenhum insumo para adicionar' : 'Selecione o insumo'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {disponiveis.map((i) => (
                  <SelectItem key={i.id} value={String(i.id)}>
                    {i.nome} ({formatarQuantidade(i.saldo)} {ROTULO_UNIDADE[i.unidade]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {custoPrevisto > 0 && (
        <p className="text-corpo font-medium tabular-nums">
          Custo previsto dos insumos: {formatarMoeda(custoPrevisto)}
          <span className="text-meta text-muted-foreground block font-normal">
            Ao finalizar, esse valor entra no custo da safra.
          </span>
        </p>
      )}
    </div>
  )
}
