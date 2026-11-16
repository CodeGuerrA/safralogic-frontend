import { lazy, Suspense, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { useAssistente } from './useAssistente'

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
  const [jaAbriu, setJaAbriu] = useState(false)

  // Depois da primeira abertura a janela fica montada e o Dialog cuida de abrir e
  // fechar: desmontar ao fechar cortava a animação de saída. O código da janela
  // continua carregando só na primeira vez. Os botões que abrem ficam no AppShell.
  if (aberto && !jaAbriu) setJaAbriu(true)
  if (!isAuthenticated || !(aberto || jaAbriu)) return null

  return (
    <Suspense fallback={null}>
      <JanelaAssistente />
    </Suspense>
  )
}
