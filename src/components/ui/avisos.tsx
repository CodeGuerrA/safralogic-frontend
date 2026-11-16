import { Toaster } from 'sonner'

/** Região dos avisos de confirmação ("Produtor salvo"), ADR-14. Um só, no topo do app. */
export function Avisos() {
  return (
    <Toaster
      position="bottom-center"
      toastOptions={{
        classNames: {
          toast:
            'bg-card! border-border! text-foreground! rounded-cartao! text-corpo! shadow-xl!',
          description: 'text-muted-foreground! text-meta!',
          icon: 'text-success!',
          // Alvo de 44 px na ação "Desfazer".
          actionButton:
            'min-h-11! rounded-botao! bg-primary! px-4! text-primary-foreground! font-medium!',
        },
      }}
    />
  )
}
