import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { cancelarTrocaDeEmail, buscarTrocaDeEmailPendente } from '@/api/users'
import { useAuth } from '@/features/auth/useAuth'
import { TrocarEmailDialog } from '@/features/perfil/TrocarEmailDialog'
import { TrocarSenhaDialog } from '@/features/perfil/TrocarSenhaDialog'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { Dado } from '@/components/ResumoDaFicha'
import { Button } from '@/components/ui/button'
import { Superficie, SuperficieTitulo } from '@/components/ui/superficie'

/**
 * Enquanto há troca pendente, olha o servidor a cada minuto e sempre que a pessoa volta para a aba (ela
 * sai para abrir o e-mail, então é na volta que a confirmação importa). Intervalo curto gastaria o limite
 * de requisições por IP do servidor à toa.
 */
const INTERVALO_DA_TROCA_PENDENTE_MS = 60_000

/**
 * Meu perfil: a conta de quem está logado. O servidor não tem consulta de perfil, então nome,
 * usuário e e-mail vêm do token. A troca de e-mail só vale depois dos links nos DOIS endereços, o
 * novo e o atual: até lá a caixa mostra o pedido como pendente, com o estado de cada endereço (lido
 * do servidor, então sobrevive a recarregar a página). Quando o pedido some sem ter sido cancelado aqui, o token é renovado: se o servidor
 * trocou o e-mail, ele encerrou as sessões e a pessoa entra de novo com o e-mail novo, em vez de
 * ver o antigo preso no token.
 */
export function PerfilPage() {
  const { user, refreshUser } = useAuth()
  const queryClient = useQueryClient()
  const userId = user?.userId ?? ''
  const [trocandoEmail, setTrocandoEmail] = useState(false)
  const [trocandoSenha, setTrocandoSenha] = useState(false)

  const chaveTroca = ['troca-de-email', userId] as const
  const troca = useQuery({
    queryKey: chaveTroca,
    queryFn: () => buscarTrocaDeEmailPendente(userId),
    enabled: userId !== '',
    refetchOnWindowFocus: 'always',
    refetchInterval: (consulta) =>
      consulta.state.data ? INTERVALO_DA_TROCA_PENDENTE_MS : false,
  })
  const pendente = troca.data ?? null
  const tinhaPendente = useRef(false)
  const cancelouAqui = useRef(false)

  const cancelar = useMutation({
    mutationFn: () => cancelarTrocaDeEmail(userId),
    onSuccess: () => {
      cancelouAqui.current = true
      queryClient.setQueryData(chaveTroca, null)
      toast.success('Troca de e-mail cancelada')
    },
    onError: () => toast.error('Não foi possível cancelar a troca. Tente de novo.'),
  })

  useEffect(() => {
    if (troca.isPending) return
    if (tinhaPendente.current && pendente === null && !cancelouAqui.current) {
      void refreshUser()
    }
    tinhaPendente.current = pendente !== null
    cancelouAqui.current = false
  }, [troca.isPending, pendente, refreshUser])

  return (
    <div className="space-y-6">
      <CabecalhoPagina titulo="Meu perfil" />

      <Superficie>
        <SuperficieTitulo
          titulo="Conta"
          acoes={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => setTrocandoEmail(true)}>
                <Mail aria-hidden />
                Trocar e-mail
              </Button>
              <Button variant="secondary" onClick={() => setTrocandoSenha(true)}>
                <KeyRound aria-hidden />
                Trocar senha
              </Button>
            </div>
          }
        />
        <dl className="px-4 py-5 sm:px-6">
          <Dado rotulo="Nome">{user?.name || 'Não informado'}</Dado>
          <Dado rotulo="Usuário">{user?.username || 'Não informado'}</Dado>
          <Dado rotulo="E-mail">{user?.email || 'Não informado'}</Dado>
          {pendente && (
            <>
              <Dado rotulo="Troca pedida">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="break-all">{pendente.pendingEmail}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => cancelar.mutate()}
                    disabled={cancelar.isPending}
                  >
                    Cancelar troca
                  </Button>
                </span>
              </Dado>
              <Dado rotulo="E-mail novo">
                {pendente.newAddressConfirmed ? 'Confirmado' : 'Falta confirmar no link enviado'}
              </Dado>
              <Dado rotulo="E-mail atual">
                {pendente.currentAddressConfirmed
                  ? 'Confirmado'
                  : 'Falta confirmar no link enviado'}
              </Dado>
            </>
          )}
        </dl>
      </Superficie>

      <TrocarEmailDialog
        aberto={trocandoEmail}
        aoMudarAberto={setTrocandoEmail}
        userId={userId}
        aoPedir={(nova) => queryClient.setQueryData(chaveTroca, nova)}
      />
      <TrocarSenhaDialog
        aberto={trocandoSenha}
        aoMudarAberto={setTrocandoSenha}
        userId={userId}
      />
    </div>
  )
}
