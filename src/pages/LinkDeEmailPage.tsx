import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { ApiError } from '@/data/erro-da-api'
import {
  useCancelarTrocaDeEmailPeloLink,
  useConfirmarTrocaDeEmail,
  type ResultadoDaConfirmacao,
} from '@/features/perfil/data/troca-de-email'
import { PaginaPublica } from '@/components/layout/PaginaPublica'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

/** O que mostrar depois que o servidor aceitou o link. */
interface Desfecho {
  readonly titulo: string
  readonly texto: string
  /** Pedido que a pessoa ainda precisa atender (ex.: sair nos outros aparelhos). */
  readonly aviso?: string
}

interface AcaoPorLinkProps {
  readonly titulo: string
  readonly explicacao: string
  readonly rotuloDoBotao: string
  readonly executar: (token: string) => Promise<Desfecho>
}

/**
 * Página aberta pelo link de um e-mail da troca de e-mail. Quem chega pode estar sem sessão, então é
 * pública e a prova é o token do link. O token é lido uma vez e tirado do endereço da página (a
 * entrada do histórico é trocada, então ele não volta pelo botão Voltar; para não seguir no cabeçalho
 * Referer a outro site, o index.html manda no-referrer), e a ação só acontece no clique: programa de
 * leitura de e-mail que abre o link sozinho não confirma nem cancela nada.
 */
function AcaoPorLink({
  titulo,
  explicacao,
  rotuloDoBotao,
  executar,
}: AcaoPorLinkProps) {
  const [parametros, setParametros] = useSearchParams()
  // Lido uma vez, na abertura: depois o endereço da página perde o token
  const [token, setToken] = useState(() => parametros.get('token') ?? '')
  const [enviando, setEnviando] = useState(false)
  const [desfecho, setDesfecho] = useState<Desfecho | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (parametros.has('token')) setParametros({}, { replace: true })
  }, [parametros, setParametros])

  async function aoClicar() {
    setEnviando(true)
    setErro(null)
    try {
      setDesfecho(await executar(token))
      setToken('')
    } catch (error) {
      setErro(
        error instanceof ApiError && error.status !== 0
          ? error.message
          : 'Não foi possível falar com o servidor. Tente de novo.',
      )
    } finally {
      setEnviando(false)
    }
  }

  const linkDoLogin = (
    <Link to="/login" className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
      Ir para o login
    </Link>
  )

  if (desfecho) {
    return (
      <PaginaPublica titulo={desfecho.titulo}>
        <output className="bg-success-subtle text-success-strong ring-success/20 text-corpo rounded-controle mb-5 flex items-start gap-2.5 px-4 py-3 ring-1">
          <CheckCircle2 className="mt-1 size-4 shrink-0" aria-hidden />
          <span>{desfecho.texto}</span>
        </output>
        {desfecho.aviso && (
          <div
            role="alert"
            className="bg-warning-subtle text-warning-strong ring-warning/20 text-corpo rounded-controle mb-5 flex items-start gap-2.5 px-4 py-3 ring-1"
          >
            <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
            <span>{desfecho.aviso}</span>
          </div>
        )}
        {linkDoLogin}
      </PaginaPublica>
    )
  }

  if (token === '') {
    return (
      <PaginaPublica titulo="Link incompleto">
        <p className="text-corpo text-muted-foreground mb-5">
          Este endereço não tem o código do link. Abra o link direto do e-mail que
          recebemos, sem copiar só uma parte.
        </p>
        {linkDoLogin}
      </PaginaPublica>
    )
  }

  return (
    <PaginaPublica titulo={titulo}>
      {erro && (
        <div
          role="alert"
          className="bg-destructive-subtle text-destructive-strong ring-destructive/20 text-corpo rounded-controle mb-5 flex items-start gap-2.5 px-4 py-3 ring-1"
        >
          <TriangleAlert className="mt-1 size-4 shrink-0" aria-hidden />
          <span>{erro}</span>
        </div>
      )}
      <p className="text-corpo text-muted-foreground mb-5">{explicacao}</p>
      <Button size="lg" className="w-full" onClick={aoClicar} disabled={enviando}>
        {enviando ? 'Enviando...' : rotuloDoBotao}
      </Button>
    </PaginaPublica>
  )
}

function desfechoDaConfirmacao(resultado: ResultadoDaConfirmacao): Desfecho {
  if (resultado.status === 'WAITING_OTHER_ADDRESS') {
    return {
      titulo: 'Falta confirmar no outro e-mail',
      texto:
        'Confirmado. A troca só vale quando o outro e-mail também confirmar: abra o link que enviamos para ele. Até lá, o e-mail da conta continua o mesmo.',
    }
  }
  return {
    titulo: 'E-mail trocado',
    texto: 'Pronto. O e-mail da sua conta foi trocado. Entre de novo com o e-mail novo.',
    aviso: resultado.sessionsEnded
      ? undefined
      : 'Não conseguimos encerrar as suas sessões. Saia nos outros aparelhos em que você está logado.',
  }
}

/** Link de confirmação, enviado ao e-mail NOVO e também ao ATUAL: a troca vale quando os dois confirmam. */
export function ConfirmarEmailPage() {
  const confirmar = useConfirmarTrocaDeEmail()
  return (
    <AcaoPorLink
      titulo="Confirmar a troca de e-mail"
      explicacao="A troca só vale depois que o e-mail novo e o atual confirmarem, cada um no seu link. Quando os dois confirmarem, o e-mail da conta muda e encerramos as suas sessões: você entra de novo com o e-mail novo."
      rotuloDoBotao="Confirmar a troca"
      executar={async (token) => desfechoDaConfirmacao(await confirmar.mutateAsync(token))}
    />
  )
}

/** "Não fui eu", no e-mail enviado ao endereço ATUAL: quem não pediu a troca cancela o pedido. */
export function CancelarTrocaDeEmailPage() {
  const cancelar = useCancelarTrocaDeEmailPeloLink()
  return (
    <AcaoPorLink
      titulo="Cancelar troca de e-mail"
      explicacao="Se você não pediu para trocar o e-mail da conta, cancele o pedido. O e-mail continua o mesmo. Depois, entre e troque a sua senha por precaução."
      rotuloDoBotao="Não fui eu, cancelar a troca"
      executar={async (token) => {
        await cancelar.mutateAsync(token)
        return {
          titulo: 'Troca cancelada',
          texto:
            'O pedido foi cancelado e o e-mail da conta continua o mesmo. Se não foi você, entre e troque a sua senha.',
        }
      }}
    />
  )
}
