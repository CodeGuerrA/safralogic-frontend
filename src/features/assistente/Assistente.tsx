import { lazy, Suspense } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { useAssistente } from './useAssistente'
import { BotaoAssistente } from './BotaoAssistente'

/*
 * react-markdown + remark-gfm só entram no bundle quando o usuário abre o
 * chat pela primeira vez — quem nunca abre (ou nem chegou a logar) não paga
 * nada por isso.
 */
const JanelaAssistente = lazy(() =>
  import('./JanelaAssistente').then((m) => ({ default: m.JanelaAssistente })),
)

export function Assistente() {
  const { isAuthenticated } = useAuth()
  const { aberto } = useAssistente()

  if (!isAuthenticated) return null

  return (
    <>
      <BotaoAssistente />
      {aberto && (
        <Suspense fallback={null}>
          <JanelaAssistente />
        </Suspense>
      )}
    </>
  )
}
