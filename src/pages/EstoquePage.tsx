import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { PackageSearch, Search } from 'lucide-react'
import { toast } from 'sonner'
import { INSUMOS_POR_PAGINA, listarFazendas, listarInsumos } from '@/api/recursos'
import { ROTULO_GRUPO, ROTULO_UNIDADE } from '@/api/tipos'
import { formatarMoeda, formatarQuantidade } from '@/lib/formatadores'
import { Aviso } from '@/components/Aviso'
import { BotaoDaSecao } from '@/components/Secao'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { EstadoErro } from '@/components/EstadoErro'
import { Paginacao } from '@/components/Paginacao'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Superficie } from '@/components/ui/superficie'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { InsumoFormDialog } from '@/features/estoque/InsumoFormDialog'
import { SITUACAO } from '@/features/estoque/aparencia'
import { textoDoTotal } from '@/features/estoque/total'

const TODAS = 'todas'

/**
 * Estoque de insumos: uma lista paginada no servidor, com busca, fazenda e "abaixo do mínimo".
 * O saldo baixa sozinho quando uma operação com insumo é finalizada.
 */
export function EstoquePage() {
  const [busca, setBusca] = useState('')
  const [buscaAplicada, setBuscaAplicada] = useState('')
  const [fazenda, setFazenda] = useState(TODAS)
  const [soAbaixo, setSoAbaixo] = useState(false)
  const [pagina, setPagina] = useState(0)
  const [cadastroAberto, setCadastroAberto] = useState(false)

  // A busca só vai ao servidor depois de uma pausa na digitação.
  useEffect(() => {
    const espera = setTimeout(() => {
      setBuscaAplicada(busca)
      setPagina(0)
    }, 300)
    return () => clearTimeout(espera)
  }, [busca])

  const fazendas = useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })
  const fazendaId = fazenda === TODAS ? undefined : Number(fazenda)
  const insumos = useQuery({
    queryKey: ['insumos', fazendaId, buscaAplicada, soAbaixo, pagina],
    queryFn: () =>
      listarInsumos({ fazendaId, busca: buscaAplicada, abaixoDoMinimo: soAbaixo, pagina }),
    placeholderData: keepPreviousData,
  })

  const nomeDaFazenda = new Map((fazendas.data ?? []).map((f) => [f.id, f.name]))
  const filtrando = buscaAplicada.trim() !== '' || soAbaixo || fazendaId !== undefined

  if (insumos.error && !insumos.data) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o estoque"
        erro={insumos.error}
        aoTentarDeNovo={() => void insumos.refetch()}
      />
    )
  }

  const itens = insumos.data?.itens ?? []
  const semNenhum = insumos.data && insumos.data.totalItens === 0 && !filtrando

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoPagina titulo="Estoque" />

      <Superficie>
        <div className="border-border flex flex-col gap-3 border-b p-4 sm:p-6 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="estoque-busca">Buscar insumo</Label>
            <div className="relative">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <Input
                id="estoque-busca"
                type="search"
                className="pl-9"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2 lg:w-60">
            <Label htmlFor="estoque-fazenda">Fazenda</Label>
            <Select
              value={fazenda}
              onValueChange={(valor) => {
                setFazenda(valor)
                setPagina(0)
              }}
            >
              <SelectTrigger id="estoque-fazenda" aria-label="Fazenda">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODAS}>Todas as fazendas</SelectItem>
                {(fazendas.data ?? []).map((f) => (
                  <SelectItem key={f.id} value={String(f.id)}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="text-corpo flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-5"
              checked={soAbaixo}
              onChange={(e) => {
                setSoAbaixo(e.target.checked)
                setPagina(0)
              }}
            />
            Só abaixo do mínimo
          </label>
          <BotaoDaSecao
            acao={{
              rotulo: 'Cadastrar insumo',
              aoClicar: () => setCadastroAberto(true),
              principal: true,
            }}
          />
        </div>

        {insumos.isPending ? (
          <div className="space-y-3 p-4 sm:p-6">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : semNenhum ? (
          <Aviso
            icone={PackageSearch}
            titulo="Nenhum insumo cadastrado"
            texto="Cadastre sementes, adubos, corretivos e defensivos para o saldo baixar sozinho a cada operação finalizada."
            acao={
              <BotaoDaSecao
                acao={{
                  rotulo: 'Cadastrar insumo',
                  aoClicar: () => setCadastroAberto(true),
                  principal: true,
                }}
              />
            }
          />
        ) : itens.length === 0 ? (
          <Aviso
            icone={PackageSearch}
            titulo="Nenhum insumo encontrado"
            texto="Mude a busca ou tire um filtro para ver mais."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <caption className="sr-only">Insumos em estoque</caption>
                <thead className="text-meta text-muted-foreground border-border border-b">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                      Insumo
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Saldo
                    </th>
                    <th scope="col" className="max-sm:hidden px-4 py-3 text-right font-medium">
                      Preço médio
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium sm:px-6">
                      Situação
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {itens.map((insumo) => {
                    const situacao = SITUACAO[insumo.situacao]
                    return (
                      <tr key={insumo.id}>
                        <td className="px-4 py-3 sm:px-6">
                          <Link
                            to={`/estoque/${insumo.id}`}
                            className="text-primary hover:text-primary-hover rounded-controle relative font-medium underline-offset-4 hover:underline max-lg:after:absolute max-lg:after:inset-x-0 max-lg:after:-inset-y-2.5" // design-ok: alvo de 44 px pelo ::after
                          >
                            {insumo.nome}
                          </Link>
                          <span className="text-meta text-muted-foreground block">
                            {ROTULO_GRUPO[insumo.grupo]}
                            {fazendaId === undefined && nomeDaFazenda.has(insumo.farmId)
                              ? `, ${nomeDaFazenda.get(insumo.farmId)}`
                              : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatarQuantidade(insumo.saldo)} {ROTULO_UNIDADE[insumo.unidade]}
                        </td>
                        <td className="max-sm:hidden px-4 py-3 text-right tabular-nums">
                          {formatarMoeda(insumo.custoMedio)}
                        </td>
                        <td className="px-4 py-3 sm:px-6">
                          <Badge variant={situacao.variante}>{situacao.rotulo}</Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-border flex flex-col gap-3 border-t p-4 sm:p-6">
              <p className="text-meta text-muted-foreground">
                {textoDoTotal(
                  insumos.data.pagina,
                  itens.length,
                  insumos.data.totalItens,
                  INSUMOS_POR_PAGINA,
                  { singular: 'insumo', plural: 'insumos' },
                )}
              </p>
              <Paginacao
                pagina={insumos.data.pagina}
                totalPaginas={insumos.data.totalPaginas}
                aoAnterior={() => setPagina((p) => Math.max(p - 1, 0))}
                aoProxima={() => setPagina((p) => p + 1)}
              />
            </div>
          </>
        )}
      </Superficie>

      <InsumoFormDialog
        aberto={cadastroAberto}
        aoMudarAberto={setCadastroAberto}
        fazendas={fazendas.data ?? []}
        fazendaInicial={fazendaId ?? null}
        aoSalvar={(insumo) => toast.success('Insumo salvo', { description: insumo.nome })}
      />
    </div>
  )
}
