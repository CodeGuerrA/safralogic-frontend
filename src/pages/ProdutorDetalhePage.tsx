import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Mail, Plus, SearchX, Warehouse } from 'lucide-react'
import { toast } from 'sonner'
import { listarFazendas, listarProdutores, excluirProdutor } from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { contagemDaLista, formatarTelefone, plural } from '@/lib/formatadores'
import { EstadoErro } from '@/components/EstadoErro'
import { Aviso } from '@/components/Aviso'
import { Secao } from '@/components/Secao'
import { DadosFicha } from '@/components/DadosFicha'
import { ListaFicha } from '@/components/ListaFicha'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { ProdutorFormDialog } from '@/features/produtores/ProdutorFormDialog'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'

/**
 * Perfil do produtor + fazendas dele.
 *
 * Segue o mesmo join no cliente das listagens (ProdutoresPage, FazendasPage):
 * os dois recursos já são buscados por elas com a mesma queryKey, então
 * chegar aqui a partir da listagem não refaz a requisição — só filtra o
 * produtor e as fazendas pelo id da rota.
 */
export function ProdutorDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const produtorId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [produtores, fazendas] = useQueries({
    queries: [
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
    ],
  })

  const erro = produtores.error ?? fazendas.error
  const carregando = produtores.isPending

  const produtor = produtores.data?.find((p) => p.id === produtorId)

  const [editarAberto, setEditarAberto] = useState(false)
  const [novaFazendaAberta, setNovaFazendaAberta] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!produtor) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirProdutor(produtor.id)
      await queryClient.invalidateQueries({ queryKey: ['produtores'] })
      toast.success('Produtor excluído', { description: produtor.name })
      navigate('/produtores')
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir o produtor.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  const fazendasDoProdutor = useMemo<Fazenda[]>(
    () => (fazendas.data ?? []).filter((f) => f.producerId === produtorId),
    [fazendas.data, produtorId],
  )

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o produtor"
        erro={erro}
        aoTentarDeNovo={() => {
          void produtores.refetch()
          void fazendas.refetch()
        }}
      />
    )
  }

  if (!carregando && !produtor) {
    return (
      <Aviso
        icone={SearchX}
        titulo="Produtor não encontrado"
        texto="Ele pode ter sido excluído, ou o endereço está errado."
        acao={
          <Button variant="secondary" onClick={() => navigate('/produtores')}>
            <ArrowLeft aria-hidden />
            Voltar para produtores
          </Button>
        }
      />
    )
  }

  const totalFazendas = fazendasDoProdutor.length
  const cadastrarFazenda = () => setNovaFazendaAberta(true)

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoDetalhe
        itensBreadcrumb={[
          { rotulo: 'Produtores', para: '/produtores' },
          { rotulo: produtor?.name ?? '' },
        ]}
        nome={produtor?.name ?? ''}
        subtitulo={
          fazendas.data &&
          contagemDaLista(
            totalFazendas,
            'fazenda',
            'fazendas',
            'Nenhuma fazenda cadastrada',
          )
        }
        carregando={carregando}
        aoEditar={() => setEditarAberto(true)}
        acaoPrincipal={
          <Button size="lg" onClick={cadastrarFazenda}>
            <Plus aria-hidden />
            Cadastrar fazenda
          </Button>
        }
        aoExcluir={() => setExcluirAberto(true)}
        rotuloExcluir="Excluir produtor"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Secao titulo="Fazendas" contagem={fazendas.data ? totalFazendas : undefined}>
          {fazendas.isPending && <Skeleton className="rounded-cartao h-32 w-full" />}
          {fazendas.data && totalFazendas === 0 && (
            <Aviso
              icone={Warehouse}
              titulo="Nenhuma fazenda cadastrada"
              texto="Cada fazenda agrupa os talhões do produtor."
              acao={
                <Button variant="secondary" onClick={cadastrarFazenda}>
                  <Plus aria-hidden />
                  Cadastrar a primeira fazenda
                </Button>
              }
            />
          )}
          {totalFazendas > 0 && (
            <ListaFicha
              itens={fazendasDoProdutor.map((f) => ({
                chave: f.id,
                href: `/fazendas/${f.id}`,
                titulo: f.name,
                detalhe: [f.city, f.state].filter(Boolean).join(', ') || 'Sem cidade',
                lateral:
                  f.fieldCount === 0
                    ? 'Nenhum talhão'
                    : `${f.fieldCount} ${plural(f.fieldCount, 'talhão', 'talhões')}`,
              }))}
            />
          )}
        </Secao>

        {produtor && (
          <Secao titulo="Contato">
            <DadosFicha
              itens={[
                {
                  rotulo: 'WhatsApp',
                  valor: produtor.whatsapp ? (
                    <span className="tabular-nums">
                      {formatarTelefone(produtor.whatsapp)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Sem WhatsApp</span>
                  ),
                },
                {
                  rotulo: 'E-mail',
                  valor: produtor.email ? (
                    <a
                      href={`mailto:${produtor.email}`}
                      className="text-primary hover:text-primary-hover inline-flex items-center gap-1.5 break-all transition-colors max-lg:min-h-11"
                    >
                      <Mail className="size-3.5 shrink-0" aria-hidden />
                      {produtor.email}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">Sem e-mail</span>
                  ),
                },
              ]}
            />
          </Secao>
        )}
      </div>

      {produtor && (
        <>
          <ProdutorFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            produtor={produtor}
            aoSalvar={(p) => toast.success('Produtor salvo', { description: p.name })}
          />

          <FazendaFormDialog
            aberto={novaFazendaAberta}
            aoMudarAberto={setNovaFazendaAberta}
            produtorFixoId={produtor.id}
            aoSalvar={(f) => toast.success('Fazenda salva', { description: f.name })}
          />

          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir produtor"
            descricao={
              <>
                Excluir <strong>{produtor.name}</strong> apaga também as fazendas, os
                talhões e tudo o que foi registrado neles. Não dá para desfazer.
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
