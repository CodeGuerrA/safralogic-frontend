import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Leaf } from 'lucide-react'

interface PaginaPublicaProps {
  readonly titulo: string
  readonly subtitulo?: string
  readonly children: ReactNode
}

/**
 * Cartão centralizado para as telas públicas de senha (recuperar, redefinir,
 * definir). Reusa a mesma linguagem visual do cartão do login — badge,
 * cartão sólido com os tokens do tema — mas sem a foto e a cortina de
 * abertura: aquela intro é para a primeira impressão de uma tela de uso
 * diário, e essas aqui são telas de uso raro, de passagem.
 */
export function PaginaPublica({ titulo, subtitulo, children }: PaginaPublicaProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950">
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-950 to-emerald-950/40"
      />

      <div className="relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-10">
        <Link to="/login" className="mb-8 flex min-h-11 items-center gap-3 text-white">
          <span className="grid size-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <Leaf className="size-5" aria-hidden />
          </span>
          <span className="text-xl font-semibold tracking-tight">SafraLogic</span>
        </Link>

        <div className="bg-background border-border rounded-modal w-full border p-6 shadow-2xl sm:p-8">
          <h1 className="text-secao text-foreground font-semibold">{titulo}</h1>
          {subtitulo && <p className="text-corpo text-muted-foreground mt-1">{subtitulo}</p>}
          <div className="mt-6">{children}</div>
        </div>

        <p className="text-meta mt-8 text-white/60">© 2026 SafraLogic</p>
      </div>
    </div>
  )
}
