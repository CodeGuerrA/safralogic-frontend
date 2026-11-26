import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { listarCiclosDoTalhao, listarOperacoes } from '@/api/recursos'
import type { Fazenda, Operacao, Talhao } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import {
  Dado,
  LINK_DO_DADO,
  LinhaDeAcao,
  ResumoDaFicha,
} from '@/components/ResumoDaFicha'
import { diasEntre } from '@/lib/datas'
import { hojeIso } from '@/relogio'
import { formatarArea, formatarData, plural } from '@/lib/formatadores'
import { useCrudDialogs } from '@/hooks/useCrudDialogs'
import { APARENCIA_OPERACAO } from '@/features/operacoes/aparencia'
import { OperacaoFormDialog } from '@/features/operacoes/OperacaoFormDialog'
import {
  estaAtrasada,
  proximaOperacao,
  quandoAcontece,
} from '@/features/operacoes/situacao'
import { LinhaDaSafra } from './LinhaDaSafra'
import { ROTULOS_DO_RESUMO } from './rotulosDaFicha'

const MAXIMO_DE_LINHAS = 3

/** "Atrasada há 89 dias, era 19/08/2026" ou "Hoje, às 07:00". */
function quandoEscrito(operacao: Operacao, hoje: string) {
  if (!estaAtrasada(operacao, hoje)) return quandoAcontece(operacao, hoje)
  const dias = diasEntre(operacao.date, hoje)
  return `Atrasada há ${dias} ${plural(dias, 'dia', 'dias')}, era ${formatarData(operacao.date)}`
}

interface TopoDoTalhaoProps {
  readonly talhao: Talhao
  readonly fazenda?: Fazenda
  /** Troca para a aba Operações (o "Ver as N operações"). */
  readonly aoVerOperacoes: () => void
  /** Editar e Excluir da ficha, no alto da caixa. */
  readonly acoes?: ReactNode
  /** A largura que o esqueleto mediu para a linha da safra (evita o salto de altura). */
  readonly larguraDaLinha?: number
}

/**
 * Topo da ficha do talhão: à esquerda o que pede ação (atrasadas e de hoje, com
 * Remarcar), à direita os dados do talhão e, embaixo, a linha da safra. Lê as mesmas
 * consultas das abas (mesmas chaves), então não faz requisição a mais.
 */
export function TopoDoTalhao({
  talhao,
  fazenda,
  aoVerOperacoes,
  acoes,
  larguraDaLinha,
}: TopoDoTalhaoProps) {
  const operacoes = useQuery({ queryKey: ['operacoes'], queryFn: listarOperacoes })
  const ciclos = useQuery({
    queryKey: ['ciclos', talhao.id],
    queryFn: () => listarCiclosDoTalhao(talhao.id),
  })
  const { formAberto, itemForm, aoMudarFormAberto, abrirCriar, abrirEditar } =
    useCrudDialogs<Operacao>()

  const hoje = hojeIso()
  const cicloAtivo = ciclos.data?.find((c) => c.status === 'ACTIVE') ?? null
  const doTalhao = (operacoes.data ?? []).filter((o) => o.fieldId === talhao.id)

  // O trilho e a contagem mostram a safra aberta (operação sem safra entra, de outra
  // safra não), para os dois números da caixa falarem da mesma coisa.
  const daSafra = cicloAtivo
    ? doTalhao.filter((o) => o.cycleId === null || o.cycleId === String(cicloAtivo.id))
    : doTalhao
  const feitas = daSafra.filter((o) => o.status === 'COMPLETED').length

  const urgentes = doTalhao
    .filter((o) => o.status === 'PENDING' && o.date <= hoje)
    .sort((a, b) => `${a.date} ${a.hora}`.localeCompare(`${b.date} ${b.hora}`))
  const proxima = proximaOperacao(doTalhao)
  const carregando = operacoes.isPending

  function linha(operacao: Operacao, tom: 'atrasada' | 'hoje' | 'proxima') {
    const { icone, cor, rotulo } = APARENCIA_OPERACAO[operacao.type]
    return (
      <LinhaDeAcao
        key={operacao.id}
        icone={icone}
        cor={cor}
        titulo={rotulo}
        quando={quandoEscrito(operacao, hoje)}
        tom={tom}
        acao={
          tom === 'proxima' ? undefined : (
            <Button
              variant="secondary"
              size="sm"
              className="max-lg:h-11"
              onClick={() => abrirEditar(operacao)}
            >
              Remarcar
              <span className="sr-only">
                {' '}
                {rotulo} de {formatarData(operacao.date)}
              </span>
            </Button>
          )
        }
      />
    )
  }

  const semPendencias = proxima ? (
    <ul>{linha(proxima, 'proxima')}</ul>
  ) : (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-corpo text-muted-foreground">Nenhuma operação agendada</p>
      <Button variant="secondary" size="sm" className="max-lg:h-11" onClick={abrirCriar}>
        Agendar operação
      </Button>
    </div>
  )

  return (
    <>
      <ResumoDaFicha
        rotulo="Resumo do talhão"
        acoes={acoes}
        tituloDados="Talhão"
        acao={{
          pendentes: urgentes.length,
          carregando,
          semPendencias,
          mais:
            urgentes.length > MAXIMO_DE_LINHAS ? (
              <Button variant="link" size="sm" onClick={aoVerOperacoes}>
                Ver as {urgentes.length} operações
              </Button>
            ) : undefined,
          children: urgentes
            .slice(0, MAXIMO_DE_LINHAS)
            .map((o) => linha(o, o.date === hoje ? 'hoje' : 'atrasada')),
        }}
        dados={
          <>
            <Dado rotulo={ROTULOS_DO_RESUMO.area}>{formatarArea(talhao.area)}</Dado>
            <Dado rotulo={ROTULOS_DO_RESUMO.cultura}>{talhao.crop || 'Sem cultura'}</Dado>
            <Dado rotulo={ROTULOS_DO_RESUMO.solo}>
              {talhao.soilType || 'Não informado'}
            </Dado>
            <Dado rotulo={ROTULOS_DO_RESUMO.fazenda}>
              {fazenda ? (
                <Link to={`/fazendas/${fazenda.id}`} className={LINK_DO_DADO}>
                  {fazenda.name}
                </Link>
              ) : (
                '—'
              )}
            </Dado>
            <Dado rotulo={ROTULOS_DO_RESUMO.safraAtual}>
              {ciclos.isPending
                ? '—'
                : cicloAtivo
                  ? `${cicloAtivo.name}, desde ${formatarData(cicloAtivo.startDate)}`
                  : 'Nenhuma safra aberta'}
            </Dado>
            <Dado
              rotulo={
                cicloAtivo
                  ? ROTULOS_DO_RESUMO.operacoesDaSafra
                  : ROTULOS_DO_RESUMO.operacoes
              }
            >
              {carregando
                ? '—'
                : daSafra.length === 0
                  ? 'Nenhuma registrada'
                  : `${feitas} de ${daSafra.length} ${plural(daSafra.length, 'feita', 'feitas')}`}
            </Dado>
          </>
        }
        faixa={
          <LinhaDaSafra
            operacoes={daSafra}
            inicio={cicloAtivo?.startDate}
            carregando={carregando}
            larguraInicial={larguraDaLinha}
          />
        }
      />

      <OperacaoFormDialog
        aberto={formAberto}
        aoMudarAberto={aoMudarFormAberto}
        operacao={itemForm}
        fieldId={talhao.id}
        cicloAtivoId={cicloAtivo?.id ?? null}
        aoSalvar={(op) =>
          toast.success('Operação salva', {
            description: APARENCIA_OPERACAO[op.type].rotulo,
          })
        }
      />
    </>
  )
}
