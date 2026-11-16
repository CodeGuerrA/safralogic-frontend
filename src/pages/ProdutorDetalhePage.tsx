import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Mail, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import {
  listarFazendas,
  listarProdutores,
  listarTalhoes,
  listarOperacoes,
  excluirProdutor,
} from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'
import { ApiError } from '@/api/client'
import { EstadoErro } from '@/components/EstadoErro'
import { Aviso } from '@/components/Aviso'
import { Button } from '@/components/ui/button'
import { Dado, LINK_DO_DADO } from '@/components/ResumoDaFicha'
import { cn } from '@/lib/utils'
import { formatarArea, formatarDocumento, formatarTelefone } from '@/lib/formatadores'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { AcoesDaFicha } from '@/components/AcoesDaFicha'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { ProdutorFormDialog } from '@/features/produtores/ProdutorFormDialog'
import { FazendaFormDialog } from '@/features/fazendas/FazendaFormDialog'
import { FazendasDoProdutor } from '@/features/produtores/FazendasDoProdutor'

/**
 * Perfil do produtor + fazendas dele: uma caixa com o documento, o contato e os
 * totais, e a caixa das fazendas com a lista e a situação de cada uma (atrasadas no
 * topo, busca e 20 por página). O que pede ação
 * (operação atrasada, Remarcar) mora só na ficha do talhão; aqui a situação aponta.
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

  const [produtores, fazendas, talhoes, operacoes] = useQueries({
    queries: [
      { queryKey: ['produtores'], queryFn: listarProdutores },
      { queryKey: ['fazendas'], queryFn: listarFazendas },
      { queryKey: ['talhoes'], queryFn: listarTalhoes },
      { queryKey: ['operacoes'], queryFn: listarOperacoes },
    ],
  })

  // Sem talhões e operações, o resumo e a lista diriam "Em dia" sem ser verdade: erro também.
  const erro = produtores.error ?? fazendas.error ?? talhoes.error ?? operacoes.error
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
  const talhoesDoProdutor = useMemo(() => {
    const ids = new Set(fazendasDoProdutor.map((f) => f.id))
    return (talhoes.data ?? []).filter((t) => ids.has(t.farmId))
  }, [talhoes.data, fazendasDoProdutor])
  const operacoesDoProdutor = useMemo(() => {
    if (!operacoes.data) return undefined
    const ids = new Set(talhoesDoProdutor.map((t) => t.id))
    return operacoes.data.filter((o) => ids.has(o.fieldId))
  }, [operacoes.data, talhoesDoProdutor])

  if (erro) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o produtor"
        erro={erro}
        aoTentarDeNovo={() => {
          void produtores.refetch()
          void fazendas.refetch()
          void talhoes.refetch()
          void operacoes.refetch()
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
  // A API pode devolver só a máscara ("***.***.***-**"), que não informa nada: só aparece o que dá para ler.
  const digitos = produtor?.document?.replaceAll(/\D/g, '').length
  const documentoLegivel = digitos === 11 || digitos === 14
  const cadastrarFazenda = () => setNovaFazendaAberta(true)
  const dadosCarregados = fazendas.data !== undefined && talhoes.data !== undefined
  const carregandoDado = (
    <span className="text-muted-foreground font-normal">Carregando</span>
  )

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoDetalhe
        itensBreadcrumb={[
          { rotulo: 'Produtores', para: '/produtores' },
          { rotulo: produtor?.name ?? '' },
        ]}
        nome={produtor?.name ?? ''}
        carregando={carregando}
      />

      {produtor && (
        <>
          <Superficie>
            <SuperficieTitulo
              titulo="Produtor"
              acoes={
                <AcoesDaFicha
                  aoEditar={() => setEditarAberto(true)}
                  aoExcluir={() => setExcluirAberto(true)}
                  rotuloExcluir="Excluir produtor"
                />
              }
            />
            <dl className="divide-border max-w-xl divide-y p-4 sm:p-6">
              {documentoLegivel && (
                <Dado rotulo="Documento">{formatarDocumento(produtor.document)}</Dado>
              )}
              {produtor.whatsapp && (
                <Dado rotulo="WhatsApp">{formatarTelefone(produtor.whatsapp)}</Dado>
              )}
              {produtor.email && (
                <Dado rotulo="E-mail">
                  <a
                    href={`mailto:${produtor.email}`}
                    className={cn(LINK_DO_DADO, 'break-words')}
                  >
                    {/* Ícone dentro do texto: com e-mail longo, ele fica na primeira linha. */}
                    <Mail
                      className="mr-1.5 inline size-3.5 align-[-0.125em]"
                      aria-hidden
                    />
                    {/* Quebra só no @, nunca no meio da palavra. */}
                    {produtor.email.split('@')[0]}
                    <wbr />@{produtor.email.split('@').slice(1).join('@')}
                  </a>
                </Dado>
              )}
              <Dado rotulo="Fazendas">
                {fazendas.data ? totalFazendas : carregandoDado}
              </Dado>
              <Dado rotulo="Área total">
                {dadosCarregados
                  ? formatarArea(talhoesDoProdutor.reduce((soma, t) => soma + t.area, 0))
                  : carregandoDado}
              </Dado>
            </dl>
          </Superficie>

          <Superficie>
            <SuperficieTitulo
              titulo="Fazendas"
              contagem={fazendas.data ? totalFazendas : undefined}
            />
            <div className="p-4 sm:p-6">
              <FazendasDoProdutor
                fazendas={fazendasDoProdutor}
                talhoes={talhoesDoProdutor}
                operacoes={operacoesDoProdutor}
                carregando={
                  fazendas.isPending || talhoes.isPending || operacoes.isPending
                }
                aoCadastrar={cadastrarFazenda}
              />
            </div>
          </Superficie>
        </>
      )}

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
