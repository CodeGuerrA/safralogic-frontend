import { useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { listarFazendas, listarTalhoes, obterRegiaoManual } from '@/api/recursos'
import { formatarArea } from '@/lib/formatadores'
import { EstadoErro } from '@/components/EstadoErro'
import { Breadcrumb } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Empty, EmptyContent, EmptyDescription, EmptyTitle } from '@/components/ui/empty'
import { CalculadoraTalhao } from '@/features/talhoes/calculadora/instrumento/CalculadoraTalhao'
import { teclaDoMetodoDaRegiao } from '@/features/talhoes/calculadora/instrumento/metodos'
import { HistoricoCalculos } from '@/features/talhoes/calculadora/HistoricoCalculos'

/**
 * Calculadora agronômica do talhão, em página própria (saiu do modal de abas):
 * o trabalho é longo, vai do laudo à dose, e merece a tela inteira e um link.
 * Mesmo join no cliente de TalhaoDetalhePage; a UF da fazenda escolhe a tecla do
 * método da região (regra no backend, /agro-calculations/regions/{uf}).
 */
export function CalculadoraTalhaoPage() {
  const { id } = useParams<{ id: string }>()
  const talhaoId = Number(id)
  const navigate = useNavigate()

  const [talhoes, fazendas] = useQueries({
    queries: [
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
    ],
  })
  const talhao = talhoes.data?.find((t) => t.id === talhaoId)
  const fazenda = fazendas.data?.find((f) => f.id === talhao?.farmId)
  const uf = fazenda?.state ?? null

  const regiao = useQuery({
    queryKey: ['regiao-manual', uf],
    queryFn: () => obterRegiaoManual(uf!),
    enabled: !!uf,
    staleTime: Infinity,
    retry: false,
  })

  const erro = talhoes.error ?? fazendas.error
  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para abrir a calculadora"
        mensagem={erro.message}
        aoTentarDeNovo={() => {
          void talhoes.refetch()
          void fazendas.refetch()
        }}
      />
    )
  }

  if (!talhoes.isPending && !talhao) {
    return (
      <Empty className="min-h-[45vh]">
        <EmptyContent>
          <EmptyTitle className="mt-0 text-lg">Talhão não encontrado</EmptyTitle>
          <EmptyDescription>
            Ele pode ter sido removido ou o link está incorreto.
          </EmptyDescription>
          <Button onClick={() => navigate('/talhoes')} className="mt-5">
            <ArrowLeft aria-hidden />
            Voltar para talhões
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  // O instrumento abre na tecla da região: espera a região para não abrir em outra e pular.
  const carregando = talhoes.isPending || fazendas.isPending || (!!uf && regiao.isPending)

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      <header className="space-y-3">
        <Breadcrumb
          itens={[
            {
              rotulo: fazenda?.name ?? 'Talhões',
              para: fazenda ? `/fazendas/${fazenda.id}` : '/talhoes',
            },
            { rotulo: talhao?.name ?? 'Talhão', para: `/talhoes/${talhaoId}` },
            { rotulo: 'Calculadora' },
          ]}
        />
        <div className="border-border border-b pb-5">
          <h1 className="text-2xl font-bold tracking-tight">Calculadora agronômica</h1>
          {talhao ? (
            <p className="text-muted-foreground mt-1 text-sm">
              {talhao.name}, {formatarArea(talhao.area)}
              {uf ? `, fazenda em ${uf}` : ''}. Cada número sai com o passo a passo e o
              manual da conta.
            </p>
          ) : (
            <Skeleton className="mt-2 h-4 w-72" />
          )}
        </div>
      </header>

      {carregando || !talhao ? (
        <div className="grid gap-5 lg:grid-cols-12" aria-busy="true">
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-2xl lg:col-span-5 xl:col-span-4" />
        </div>
      ) : (
        <CalculadoraTalhao
          key={talhao.id}
          talhaoId={talhao.id}
          areaTalhao={talhao.area}
          uf={uf}
          metodoDaRegiao={teclaDoMetodoDaRegiao(regiao.data?.limingMethod)}
        />
      )}

      <section aria-labelledby="historico-titulo" className="space-y-3 pt-2">
        <h2 id="historico-titulo" className="text-lg font-semibold tracking-tight">
          Histórico do talhão
        </h2>
        <HistoricoCalculos talhaoId={talhaoId} />
      </section>
    </div>
  )
}
