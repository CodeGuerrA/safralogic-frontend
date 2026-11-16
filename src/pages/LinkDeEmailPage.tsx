import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { ApiError } from '@/api/client'
import { cancelarTrocaDeEmailPeloLink, confirmarTrocaDeEmail } from '@/api/users'
import { PaginaPublica } from '@/components/layout/PaginaPublica'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'

interface AcaoPorLinkProps {
  readonly titulo: string
  readonly explicacao: string
  readonly rotuloDoBotao: string
  readonly tituloDoSucesso: string
  readonly textoDoSucesso: string
  readonly executar: (token: string) => Promise<void>
}

/**
 * Página aberta pelo link de um e-mail da troca de e-mail. Quem chega pode estar sem sessão, então é
 * pública e a prova é o token do link. O token é lido uma vez e tirado do endereço da página (não
 * fica no histórico nem vai a outro site), e a ação só acontece no clique: programa de leitura de
 * e-mail que abre o link sozinho não confirma nem cancela nada.
 */
function AcaoPorLink({
  titulo,
  explicacao,
  rotuloDoBotao,
  tituloDoSucesso,
  textoDoSucesso,
  executar,
}: AcaoPorLinkProps) {
  const [parametros, setParametros] = useSearchParams()
  // Lido uma vez, na abertura: depois o endereço da página perde o token
  const [token, setToken] = useState(() => parametros.get('token') ?? '')
  const [enviando, setEnviando] = useState(false)
  const [feito, setFeito] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (parametros.has('token')) setParametros({}, { replace: true })
  }, [parametros, setParametros])

  async function aoClicar() {
    setEnviando(true)
    setErro(null)
    try {
      await executar(token)
      setToken('')
      setFeito(true)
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

  if (feito) {
    return (
      <PaginaPublica titulo={tituloDoSucesso}>
        <output className="bg-success-subtle text-success-strong ring-success/20 text-corpo rounded-controle mb-5 flex items-start gap-2.5 px-4 py-3 ring-1">
          <CheckCircle2 className="mt-1 size-4 shrink-0" aria-hidden />
          <span>{textoDoSucesso}</span>
        </output>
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

/** Link enviado ao e-mail NOVO: o dono confirma que o endereço é dele. */
export function ConfirmarEmailPage() {
  return (
    <AcaoPorLink
      titulo="Confirmar novo e-mail"
      explicacao="Ao confirmar, este passa a ser o e-mail da sua conta. Por segurança, encerramos as suas sessões e você entra de novo com o e-mail novo."
      rotuloDoBotao="Confirmar novo e-mail"
      tituloDoSucesso="E-mail trocado"
      textoDoSucesso="Pronto. O e-mail da sua conta foi trocado. Entre de novo com o e-mail novo."
      executar={confirmarTrocaDeEmail}
    />
  )
}

/** Link enviado ao e-mail ANTIGO: quem não pediu a troca cancela o pedido. */
export function CancelarTrocaDeEmailPage() {
  return (
    <AcaoPorLink
      titulo="Cancelar troca de e-mail"
      explicacao="Se você não pediu para trocar o e-mail da conta, cancele o pedido. O e-mail continua o mesmo. Depois, entre e troque a sua senha por precaução."
      rotuloDoBotao="Cancelar a troca"
      tituloDoSucesso="Troca cancelada"
      textoDoSucesso="O pedido foi cancelado e o e-mail da conta continua o mesmo. Se não foi você, entre e troque a sua senha."
      executar={cancelarTrocaDeEmailPeloLink}
    />
  )
}
