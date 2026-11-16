import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ClipboardCheck, PackagePlus, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { buscarInsumo, excluirInsumo, listarFazendas } from '@/api/recursos'
import { ROTULO_GRUPO, ROTULO_UNIDADE } from '@/api/tipos'
import { formatarMoeda, formatarQuantidade } from '@/lib/formatadores'
import { Aviso } from '@/components/Aviso'
import { AcoesDaFicha } from '@/components/AcoesDaFicha'
import { CabecalhoDetalhe } from '@/components/CabecalhoDetalhe'
import { ConfirmacaoExclusao } from '@/components/ConfirmacaoExclusao'
import { EstadoErro } from '@/components/EstadoErro'
import { Dado, LINK_DO_DADO } from '@/components/ResumoDaFicha'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'
import { AjusteDialog } from '@/features/estoque/AjusteDialog'
import { EntradaDialog } from '@/features/estoque/EntradaDialog'
import { ExtratoDoInsumo } from '@/features/estoque/ExtratoDoInsumo'
import { InsumoFormDialog } from '@/features/estoque/InsumoFormDialog'
import { SITUACAO } from '@/features/estoque/aparencia'

/** Ficha do insumo: os dados e o saldo numa caixa, o extrato com as ações de movimentar em outra. */
export function InsumoDetalhePage() {
  const { id } = useParams<{ id: string }>()
  const insumoId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const insumo = useQuery({
    queryKey: ['insumo', insumoId],
    queryFn: () => buscarInsumo(insumoId),
    retry: false,
  })
  const fazendas = useQuery({ queryKey: ['fazendas'], queryFn: listarFazendas })

  const [editarAberto, setEditarAberto] = useState(false)
  const [entradaAberta, setEntradaAberta] = useState(false)
  const [ajusteAberto, setAjusteAberto] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function confirmarExclusao() {
    if (!insumo.data) return
    setExcluindo(true)
    setErroExclusao(null)
    try {
      await excluirInsumo(insumo.data.id)
      await queryClient.invalidateQueries({ queryKey: ['insumos'] })
      toast.success('Insumo excluído', { description: insumo.data.nome })
      navigate('/estoque')
    } catch (error) {
      setErroExclusao(
        error instanceof ApiError ? error.message : 'Não foi possível excluir o insumo.',
      )
    } finally {
      setExcluindo(false)
    }
  }

  const naoAchou = insumo.error instanceof ApiError && insumo.error.status === 404
  if (naoAchou) {
    return (
      <Aviso
        icone={SearchX}
        titulo="Insumo não encontrado"
        texto="Ele pode ter sido excluído, ou o endereço está errado."
        acao={
          <Button variant="secondary" onClick={() => navigate('/estoque')}>
            <ArrowLeft aria-hidden />
            Voltar para o estoque
          </Button>
        }
      />
    )
  }
  if (insumo.error) {
    return (
      <EstadoErro
        titulo="Não deu para carregar o insumo"
        erro={insumo.error}
        aoTentarDeNovo={() => void insumo.refetch()}
      />
    )
  }

  const dados = insumo.data
  const fazenda = fazendas.data?.find((f) => f.id === dados?.farmId)
  const unidade = dados ? ROTULO_UNIDADE[dados.unidade] : ''
  const situacao = dados ? SITUACAO[dados.situacao] : null

  return (
    <div className="w-full max-w-7xl space-y-6">
      <CabecalhoDetalhe
        itensBreadcrumb={[{ rotulo: 'Estoque', para: '/estoque' }, { rotulo: dados?.nome ?? '' }]}
        nome={dados?.nome ?? ''}
        carregando={insumo.isPending}
      />

      {dados && situacao && (
        <>
          <Superficie>
            <SuperficieTitulo
              titulo="Insumo"
              acoes={
                <AcoesDaFicha
                  aoEditar={() => setEditarAberto(true)}
                  aoExcluir={() => setExcluirAberto(true)}
                  rotuloExcluir="Excluir insumo"
                />
              }
            />
            <dl className="divide-border max-w-xl divide-y p-4 sm:p-6">
              <Dado rotulo="Fazenda">
                {fazenda ? (
                  <Link to={`/fazendas/${fazenda.id}`} className={LINK_DO_DADO}>
                    {fazenda.name}
                  </Link>
                ) : (
                  <span className="text-muted-foreground font-normal">Carregando</span>
                )}
              </Dado>
              <Dado rotulo="Grupo">{ROTULO_GRUPO[dados.grupo]}</Dado>
              <Dado rotulo="Unidade">{unidade}</Dado>
              <Dado rotulo="Saldo">
                {formatarQuantidade(dados.saldo)} {unidade}
              </Dado>
              <Dado rotulo="Situação">
                <Badge variant={situacao.variante}>{situacao.rotulo}</Badge>
              </Dado>
              <Dado rotulo="Estoque mínimo">
                {dados.minimo == null ? (
                  <span className="text-muted-foreground font-normal">Não definido</span>
                ) : (
                  `${formatarQuantidade(dados.minimo)} ${unidade}`
                )}
              </Dado>
              <Dado rotulo="Preço médio">
                {formatarMoeda(dados.custoMedio)} por {unidade}
              </Dado>
              <Dado rotulo="Valor em estoque">{formatarMoeda(dados.valorEmEstoque)}</Dado>
            </dl>
          </Superficie>

          <Superficie>
            <SuperficieTitulo
              titulo="Extrato"
              acoes={
                <div className="flex flex-wrap gap-2 py-1">
                  <Button variant="secondary" size="md" onClick={() => setAjusteAberto(true)}>
                    <ClipboardCheck aria-hidden />
                    Ajustar estoque
                  </Button>
                  <Button variant="primary" size="md" onClick={() => setEntradaAberta(true)}>
                    <PackagePlus aria-hidden />
                    Registrar entrada
                  </Button>
                </div>
              }
            />
            <ExtratoDoInsumo insumo={dados} />
          </Superficie>

          <InsumoFormDialog
            aberto={editarAberto}
            aoMudarAberto={setEditarAberto}
            insumo={dados}
            fazendas={fazendas.data ?? []}
            aoSalvar={(salvo) => toast.success('Insumo salvo', { description: salvo.nome })}
          />
          <EntradaDialog
            aberto={entradaAberta}
            aoMudarAberto={setEntradaAberta}
            insumo={dados}
            aoSalvar={() => toast.success('Entrada registrada', { description: dados.nome })}
          />
          <AjusteDialog
            aberto={ajusteAberto}
            aoMudarAberto={setAjusteAberto}
            insumo={dados}
            aoSalvar={() => toast.success('Estoque ajustado', { description: dados.nome })}
          />
          <ConfirmacaoExclusao
            aberto={excluirAberto}
            aoMudarAberto={setExcluirAberto}
            titulo="Excluir insumo"
            descricao={
              <>
                Excluir <strong>{dados.nome}</strong> apaga o saldo e o extrato dele. Insumo
                usado em operação não finalizada não pode ser excluído. Não dá para desfazer.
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
