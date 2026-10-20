import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, LandPlot, Plus, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  excluirFazenda,
} from '@/api/recursos'
import type { Talhao } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { contagemDaLista, formatarArea } from '@/lib/formatadores'
import { EstadoErro } from '@/components/EstadoErro'
import { Aviso } from '@/components/Aviso'
import { Secao } from '@/components/Secao'
import { DadosFicha } from '@/components/DadosFicha'
import { ListaFicha } from '@/components/ListaFicha'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'
import { LocalizacaoCard } from '@/features/fazendas/LocalizacaoCard'
import { LocalizacaoDialog } from '@/features/fazendas/LocalizacaoDialog'
import { TalhaoFormDialog } from '@/features/talhoes/TalhaoFormDialog'

/**
 * Perfil da fazenda + talhões dela.
 *
 * Mesmo padrão de ProdutorDetalhePage: join no cliente sobre as listagens já
 * cacheadas (mesma queryKey), sem endpoint novo e sem refetch ao vir de
 * dentro do app.
 */
/** "De João Batista Moreira, em Rio Verde, GO": de quem é e onde fica, numa frase. */
function linhaDeApoio(produtor: string | undefined, cidade: string) {
  const partes = [produtor && `de ${produtor}`, cidade && `em ${cidade}`].filter(Boolean)
  const frase = partes.join(', ')
  return frase.charAt(0).toUpperCase() + frase.slice(1)
}

export function FazendaDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const fazendaId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [fazendas, produtores, talhoes] = useQueries({
    queries: [
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
    ],
  })

  const erro = fazendas.error ?? produtores.error ?? talhoes.error
  const carregando = fazendas.isPending

  const fazenda = fazendas.data?.find((f) => f.id === fazendaId)
  const produtor = produtores.data?.find((p) => p.id === fazenda?.producerId)

  const [editarAberto, setEditarAberto] = useState(false)
  const [localizacaoAberto, setLocalizacaoAberto] = useState(false)
  const [novoTalhaoAberto, setNovoTalhaoAberto] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!fazenda) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirFazenda(fazenda.id)
      await queryClient.invalidateQueries({ queryKey: ['fazendas'] })
      toast.success('Fazenda excluída', { description: fazenda.name })
      navigate(fazenda.producerId ? `/produtores/${fazenda.producerId}` : '/fazendas')
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir a fazenda.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  const talhoesDaFazenda = useMemo<Talhao[]>(
    () => (talhoes.data ?? []).filter((t) => t.farmId === fazendaId),
    [talhoes.data, fazendaId],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar a fazenda"
        erro={erro}
        aoTentarDeNovo={() => {
          void fazendas.refetch()
          void produtores.refetch()
          void talhoes.refetch()
        }}
      />
    )
  }

  if (!carregando && !fazenda) {
    return (
      <Aviso
        icone={SearchX}
        titulo="Fazenda não encontrada"
        texto="Ela pode ter sido excluída, ou o endereço está errado."
        acao={
          <Button variant="secondary" onClick={() => navigate('/fazendas')}>
            <ArrowLeft aria-hidden />
            Voltar para fazendas
          </Button>
        }
      />
    )
  }

  const totalTalhoes = talhoesDaFazenda.length
  const areaTotal = talhoesDaFazenda.reduce((soma, t) => soma + t.area, 0)
  const cadastrarTalhao = () => setNovoTalhaoAberto(true)
  const cidade = [fazenda?.city, fazenda?.state].filter(Boolean).join(', ')

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoDetalhe
        itensBreadcrumb={[
          {
            rotulo: produtor?.name ?? 'Fazendas',
            para: produtor ? `/produtores/${produtor.id}` : '/fazendas',
          },
          { rotulo: fazenda?.name ?? '' },
        ]}
        nome={fazenda?.name ?? ''}
        subtitulo={linhaDeApoio(produtor?.name, cidade)}
        carregando={carregando}
        aoEditar={() => setEditarAberto(true)}
        acaoPrincipal={
          <Button size="lg" onClick={cadastrarTalhao}>
            <Plus aria-hidden />
            Cadastrar talhão
          </Button>
        }
        aoExcluir={() => setExcluirAberto(true)}
        rotuloExcluir="Excluir fazenda"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Secao titulo="Talhões" contagem={talhoes.data ? totalTalhoes : undefined}>
          {talhoes.isPending && <Skeleton className="rounded-cartao h-32 w-full" />}
          {talhoes.data && totalTalhoes === 0 && (
            <Aviso
              icone={LandPlot}
              titulo="Nenhum talhão cadastrado"
              texto="É no talhão que ficam as visitas, as operações e as análises de solo."
              acao={
                <Button variant="secondary" onClick={cadastrarTalhao}>
                  <Plus aria-hidden />
                  Cadastrar o primeiro talhão
                </Button>
              }
            />
          )}
          {totalTalhoes > 0 && (
            <ListaFicha
              itens={talhoesDaFazenda.map((t) => ({
                chave: t.id,
                href: `/talhoes/${t.id}`,
                titulo: t.name,
                detalhe: t.crop || 'Sem cultura',
                lateral: formatarArea(t.area),
              }))}
            />
          )}
        </Secao>

        {fazenda && (
          <div className="space-y-8">
            <LocalizacaoCard
              fazenda={fazenda}
              aoEditar={() => setLocalizacaoAberto(true)}
            />
            <Secao titulo="Dados da fazenda">
              <DadosFicha
                itens={[
                  {
                    rotulo: 'Produtor',
                    valor: produtor ? (
                      <Link
                        to={`/produtores/${produtor.id}`}
                        className="text-primary hover:text-primary-hover max-lg:inline-flex max-lg:min-h-11 max-lg:items-center"
                      >
                        {produtor.name}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">Não encontrado</span>
                    ),
                  },
                  {
                    rotulo: 'Cidade',
                    valor: cidade || (
                      <span className="text-muted-foreground">Sem cidade</span>
                    ),
                  },
                  {
                    rotulo: 'Talhões',
                    valor: contagemDaLista(totalTalhoes, 'talhão', 'talhões', 'Nenhum'),
                  },
                  {
                    rotulo: 'Área total',
                    valor:
                      areaTotal > 0 ? (
                        <span className="tabular-nums">{formatarArea(areaTotal)}</span>
                      ) : (
                        <span className="text-muted-foreground">Sem talhão</span>
                      ),
                  },
                ]}
              />
            </Secao>
          </div>
        )}
      </div>

      {fazenda && (
        <>
          <FazendaFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            fazenda={fazenda}
            aoSalvar={(f) => toast.success('Fazenda salva', { description: f.name })}
          />

          <LocalizacaoDialog
            aberto={localizacaoAberto}
            aoMudarAberto={setLocalizacaoAberto}
            fazenda={fazenda}
            aoSalvar={() =>
              toast.success('Localização salva', { description: fazenda.name })
            }
          />

          <TalhaoFormDialog
            aberto={novoTalhaoAberto}
            aoMudarAberto={setNovoTalhaoAberto}
            fazendaFixaId={fazenda.id}
            aoSalvar={(t) => toast.success('Talhão salvo', { description: t.name })}
          />

          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir fazenda"
            descricao={
              <>
                Excluir <strong>{fazenda.name}</strong> apaga também os talhões e tudo o
                que foi registrado neles. Não dá para desfazer.
              </>
            }
            aoConfirmar={confirmarExclusao}
            excluindo={excluindo}
            erro={erroExclusao}
          />
        </>
      )}
    </div>
  )
}
