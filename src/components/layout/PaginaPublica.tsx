import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SimboloSafraLogic } from './MarcaSafraLogic'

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
    <div className="bg-sidebar relative min-h-dvh overflow-hidden">
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 py-10">
        {/* moldura: no fundo verde o anel de foco verde some; lá ele é branco. */}
        <div className="moldura mb-8">
          <Link
            to="/login"
            className="text-sidebar-foreground rounded-controle flex min-h-11 items-center gap-3"
          >
            <span className="bg-sidebar-selecionado text-sidebar-active rounded-controle grid size-10 place-items-center">
              <SimboloSafraLogic />
            </span>
            <span className="text-xl font-semibold tracking-tight">SafraLogic</span>
          </Link>
        </div>

        <div className="bg-background border-border rounded-modal w-full border p-6 shadow-2xl sm:p-8">
          <h1 className="text-secao text-foreground font-semibold">{titulo}</h1>
          {subtitulo && (
            <p className="text-corpo text-muted-foreground mt-1">{subtitulo}</p>
          )}
          <div className="mt-6">{children}</div>
        </div>

        <p className="text-meta text-sidebar-muted mt-8">© 2026 SafraLogic</p>
      </div>
    </div>
  )
}
