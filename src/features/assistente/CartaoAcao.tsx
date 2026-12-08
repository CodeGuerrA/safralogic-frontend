import { useEffect, useState, type ComponentType } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  Check,
  CircleAlert,
  Clock,
  Pencil,
  Plus,
  Undo2,
  X,
} from 'lucide-react'
import type { DecisaoAcao, TipoAcao } from '@/api/assistente'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { useAcoesAssistente } from './useAcoesAssistente'
import { horaDeVencimento, interpretarLinhaResumo, TITULO_ACAO } from './resumoAcao'
import type { AcaoNaMensagem, SituacaoAcao } from './tipos'

const ICONE_TIPO: Record<TipoAcao, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  criar: Plus,
  editar: Pencil,
  agendar: CalendarPlus,
  reagendar: CalendarClock,
}

interface Estado {
  texto: string
  icone: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  cor: string
}

/** O estado vai sempre em texto e ícone; a cor só reforça (tokens "strong" no piso AA). */
const ESTADO: Record<Exclude<SituacaoAcao, 'enviando'>, Estado> = {
  aguardando: { texto: 'Ainda não foi salvo', icone: Clock, cor: 'text-muted-foreground' },
  salva: { texto: 'Salvo', icone: Check, cor: 'text-success-strong' },
  desfeita: { texto: 'Desfeito', icone: Undo2, cor: 'text-muted-foreground' },
  cancelada: { texto: 'Descartado', icone: X, cor: 'text-muted-foreground' },
  vencida: { texto: 'Venceu', icone: Clock, cor: 'text-muted-foreground' },
  substituida: { texto: 'Substituída', icone: X, cor: 'text-muted-foreground' },
  falhou: { texto: 'Não salvou', icone: CircleAlert, cor: 'text-destructive-strong' },
}

const TEXTO_PADRAO: Partial<Record<SituacaoAcao, string>> = {
  cancelada: 'Nada foi gravado.',
  vencida: 'Este pedido venceu. Peça de novo ao assistente.',
  substituida: 'Substituída por um pedido mais novo.',
  falhou: 'Não foi possível salvar.',
}

/** Abre a frase do Desfeito; a do servidor vem depois e diz para onde o registro voltou. */
const FRASE_DESFEITA: Record<TipoAcao, string> = {
  criar: 'O cadastro foi desfeito.',
  editar: 'A alteração foi desfeita.',
  agendar: 'O agendamento foi desfeito.',
  reagendar: 'A remarcação foi desfeita.',
}

function textoDoRodape(acao: AcaoNaMensagem, situacao: SituacaoAcao, inativa: boolean): string | null {
  if (situacao === 'desfeita') return [FRASE_DESFEITA[acao.tipo], acao.mensagem].filter(Boolean).join(' ')
  // Descartado já diz tudo no selo; a frase do servidor só repetiria.
  if (situacao === 'cancelada') return TEXTO_PADRAO.cancelada ?? null
  return acao.mensagem ?? (inativa ? (TEXTO_PADRAO[situacao] ?? null) : null)
}

/** Vira "vencida" na tela assim que passa o prazo, sem esperar o 404 do servidor. */
function useVencimento(venceEm: string, ativo: boolean): boolean {
  const alvo = Date.parse(venceEm)
  const [vencido, setVencido] = useState(() => ativo && Date.now() >= alvo)
  useEffect(() => {
    if (!ativo || vencido) return
    // setTimeout aceita até ~24,8 dias; o prazo real é de minutos.
    const espera = Math.min(Math.max(alvo - Date.now(), 0), 2_147_000_000)
    const id = setTimeout(() => setVencido(true), espera)
    return () => clearTimeout(id)
  }, [alvo, ativo, vencido])
  return vencido
}

interface CartaoAcaoProps {
  readonly acao: AcaoNaMensagem
}

export function CartaoAcao({ acao }: CartaoAcaoProps) {
  const { decidir, fechar } = useAcoesAssistente()
  const [decisao, setDecisao] = useState<DecisaoAcao>('confirmar')
  // O CPF/CNPJ é digitado aqui e vai direto ao servidor no Confirmar: não passa pelo modelo nem fica no histórico.
  const [documento, setDocumento] = useState('')
  const exigeDocumento = acao.entradaExigida === 'documento'
  const digitosDocumento = documento.replace(/\D/g, '').length
  const documentoCompleto = digitosDocumento === 11 || digitosDocumento === 14
  const vencidoPeloRelogio = useVencimento(acao.venceEm, acao.situacao === 'aguardando')
  const situacao: SituacaoAcao =
    acao.situacao === 'aguardando' && vencidoPeloRelogio ? 'vencida' : acao.situacao

  const enviando = situacao === 'enviando'
  const aguardando = situacao === 'aguardando' || (enviando && decisao !== 'desfazer')
  const salva = situacao === 'salva' || (enviando && decisao === 'desfazer')
  const inativa = !aguardando && !salva
  // Troca de grupo = troca de situação para a pessoa; enviando não troca, senão o botão clicado perderia o foco.
  const grupo = aguardando ? 'aguardando' : salva ? 'salva' : situacao
  const estado = ESTADO[enviando ? (decisao === 'desfazer' ? 'salva' : 'aguardando') : situacao]
  const IconeEstado = estado.icone
  const IconeTipo = ICONE_TIPO[acao.tipo]
  const linhas = acao.resumo.map(interpretarLinhaResumo)
  const vence = horaDeVencimento(acao.venceEm)
  const mensagem = textoDoRodape(acao, situacao, inativa)
  const comErro = situacao === 'aguardando' && !!acao.mensagem
  // O resultado que a pessoa acabou de pedir não sai apagado como os demais encerrados.
  const apagada = inativa && situacao !== 'falhou' && situacao !== 'desfeita'

  function decidirAcao(nova: DecisaoAcao) {
    setDecisao(nova)
    void (nova === 'confirmar' && exigeDocumento ? decidir(acao, nova, documento) : decidir(acao, nova))
  }

  const idDocumento = `cartao-acao-documento-${acao.id}`

  return (
    <section
      aria-label={TITULO_ACAO[acao.tipo]}
      className="border-border bg-card text-foreground @container mt-1 w-full overflow-hidden rounded-lg border"
    >
      <header className="border-border flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b px-3 py-2.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <IconeTipo className="text-muted-foreground size-4 shrink-0" aria-hidden />
          <span>{TITULO_ACAO[acao.tipo]}</span>
        </h3>
        <p role="status" className={cn('text-legenda font-medium', estado.cor)}>
          <span key={grupo} className="cartao-acao-estado inline-flex items-center gap-1">
            <IconeEstado className="size-3.5" aria-hidden />
            {estado.texto}
          </span>
        </p>
      </header>

      <dl className="space-y-2 px-3 py-2.5 text-sm">
        {linhas.map((linha, indice) => (
          <div
            key={`${linha.rotulo}-${indice}`}
            className="grid grid-cols-1 gap-x-3 gap-y-0.5 @[18rem]:grid-cols-[6.5rem_minmax(0,1fr)]"
          >
            {linha.rotulo && <dt className="text-muted-foreground text-meta">{linha.rotulo}</dt>}
            <dd
              className={cn(
                'min-w-0 [overflow-wrap:anywhere] tabular-nums',
                !linha.rotulo && '@[18rem]:col-span-2',
                inativa && 'text-muted-foreground',
              )}
            >
              {linha.antes !== null && (
                <>
                  <span className="sr-only">de </span>
                  <del className="text-muted-foreground">{linha.antes}</del>
                  <ArrowRight className="text-muted-foreground mx-1.5 inline size-3.5 align-[-2px]" aria-hidden />
                  <span className="sr-only"> para </span>
                </>
              )}
              <span className={cn(linha.antes !== null && !inativa && 'font-semibold')}>{linha.valor}</span>
            </dd>
          </div>
        ))}
      </dl>

      <footer className="border-border border-t px-3 py-2.5">
        <div key={grupo} className="cartao-acao-estado space-y-2">
          {mensagem && (
            <p
              role={comErro || situacao === 'falhou' ? 'alert' : undefined}
              className={cn(
                'text-sm [overflow-wrap:anywhere]',
                comErro || situacao === 'falhou' ? 'text-destructive-strong' : 'text-foreground',
                apagada && 'text-muted-foreground',
              )}
            >
              {mensagem}
            </p>
          )}

          {salva && acao.falhaDesfazer && (
            // O ícone separa o erro da frase do salvo logo acima, além da cor.
            <p role="alert" className="text-destructive-strong flex items-start gap-1.5 text-sm [overflow-wrap:anywhere]">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{acao.falhaDesfazer}</span>
            </p>
          )}

          {aguardando && exigeDocumento && (
            <div className="space-y-1">
              <Label htmlFor={idDocumento}>CPF ou CNPJ</Label>
              <Input
                id={idDocumento}
                inputMode="numeric"
                autoComplete="off"
                maxLength={18}
                value={documento}
                disabled={enviando}
                aria-describedby={`${idDocumento}-dica`}
                onChange={(evento) => setDocumento(evento.target.value)}
                onKeyDown={(evento) => {
                  if (evento.key === 'Enter' && documentoCompleto && !enviando) decidirAcao('confirmar')
                }}
              />
              <p id={`${idDocumento}-dica`} className="text-muted-foreground text-legenda">
                Vai direto ao sistema, sem passar pelo assistente.
              </p>
            </div>
          )}

          {aguardando && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                loading={enviando && decisao === 'confirmar'}
                disabled={enviando || (exigeDocumento && !documentoCompleto)}
                onClick={() => decidirAcao('confirmar')}
              >
                {comErro ? 'Tentar de novo' : 'Confirmar'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={enviando && decisao === 'cancelar'}
                disabled={enviando}
                onClick={() => decidirAcao('cancelar')}
              >
                Descartar
              </Button>
              {vence && (
                <span className="text-muted-foreground text-legenda w-full @[22rem]:ml-auto @[22rem]:w-auto">
                  vale até {vence}
                </span>
              )}
            </div>
          )}

          {salva && (
            <div className="flex flex-wrap items-center gap-2">
              {acao.linkSalvo && (
                // A janela fica por cima da tela de destino (no celular, quase inteira): sem fechar,
                // a navegação acontecia por trás e o clique parecia não fazer nada. A conversa continua.
                <Link to={acao.linkSalvo} onClick={fechar} className={buttonVariants({ size: 'sm' })}>
                  Abrir
                </Link>
              )}
              {acao.idDesfazer && (
                <Button
                  size="sm"
                  variant="secondary"
                  loading={enviando}
                  disabled={enviando}
                  onClick={() => decidirAcao('desfazer')}
                >
                  <Undo2 aria-hidden />
                  Desfazer
                </Button>
              )}
            </div>
          )}
        </div>
      </footer>
    </section>
  )
}
