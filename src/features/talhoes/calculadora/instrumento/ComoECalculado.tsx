import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen } from 'lucide-react'
import { listarMetodosAgronomicos } from '@/api/recursos'
import { ApiError } from '@/api/client'
import type { ReferenciaMetodo } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { ModalPadrao } from '@/components/ui/modal-padrao'
import { Skeleton } from '@/components/ui/skeleton'

function MetodoDaLista({ metodo }: { readonly metodo: ReferenciaMetodo }) {
  return (
    <section aria-labelledby={`metodo-${metodo.code}`} className="py-5 first:pt-0 last:pb-0">
      <h3 id={`metodo-${metodo.code}`} className="text-corpo font-semibold">
        {metodo.name}
      </h3>
      <dl className="mt-3 space-y-3">
        <div>
          <dt className="text-meta text-muted-foreground">Fórmula</dt>
          {/* Monoespaçada só aqui: alinha os operadores da conta. */}
          <dd className="text-corpo font-mono break-words">{metodo.formula}</dd>
        </div>
        <div>
          <dt className="text-meta text-muted-foreground">Fonte</dt>
          <dd className="text-corpo break-words">{metodo.source}</dd>
        </div>
        {metodo.assumptions.length > 0 && (
          <div>
            <dt className="text-meta text-muted-foreground">Premissas</dt>
            <dd>
              <ul className="text-corpo list-disc space-y-1 pl-5">
                {metodo.assumptions.map((premissa) => (
                  <li key={premissa}>{premissa}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}

function ListaDeMetodos() {
  const metodos = useQuery({
    queryKey: ['metodos-agronomicos'],
    queryFn: listarMetodosAgronomicos,
    // Texto de manual: só muda com a versão do servidor.
    staleTime: Infinity,
  })

  if (metodos.isPending) {
    return (
      <div className="space-y-3" role="status" aria-label="Carregando os métodos">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    )
  }

  if (metodos.isError) {
    const mensagem =
      metodos.error instanceof ApiError && metodos.error.status < 500
        ? metodos.error.message
        : 'Não foi possível carregar os métodos.'
    return (
      <div className="space-y-3">
        <p role="alert" className="text-corpo text-destructive-strong font-medium">
          {mensagem}
        </p>
        <Button variant="secondary" onClick={() => void metodos.refetch()}>
          Tentar de novo
        </Button>
      </div>
    )
  }

  if (metodos.data.length === 0) {
    return <p className="text-corpo text-muted-foreground">Nenhum método cadastrado.</p>
  }

  return (
    <div className="divide-border divide-y">
      {metodos.data.map((metodo) => (
        <MetodoDaLista key={metodo.code} metodo={metodo} />
      ))}
    </div>
  )
}

/**
 * "Como é calculado": abre a lista de todos os métodos da calculadora, cada um com a
 * fórmula, a fonte e as premissas (GET /agro-calculations/methods). A consulta só
 * acontece com a janela aberta, e o texto fica guardado depois da primeira vez.
 */
export function ComoECalculado() {
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <Button variant="link" className="-mr-2 shrink-0 px-2" onClick={() => setAberto(true)}>
        <BookOpen aria-hidden />
        Como é calculado
      </Button>
      {aberto && (
        <ModalPadrao
          aberto
          aoMudarAberto={setAberto}
          titulo="Como é calculado"
          largura="larga"
        >
          <ListaDeMetodos />
        </ModalPadrao>
      )}
    </>
  )
}
