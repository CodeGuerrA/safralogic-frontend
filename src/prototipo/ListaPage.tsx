import { useState, type ReactNode } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Plus,
  Search,
  UsersRound,
  WifiOff,
} from 'lucide-react'
import { buttonVariants } from '@/components/ui/button-variants'
import { cn } from '@/lib/utils'
import { CadastroProdutor } from './CadastroProdutor'
import { PRODUTORES } from './dados'

type Estado = 'dados' | 'vazio' | 'carregando' | 'erro'

const ESTADOS: { valor: Estado; rotulo: string }[] = [
  { valor: 'dados', rotulo: 'Com dados' },
  { valor: 'vazio', rotulo: 'Vazio' },
  { valor: 'carregando', rotulo: 'Carregando' },
  { valor: 'erro', rotulo: 'Erro' },
]

const botaoPrincipal = cn(
  buttonVariants({ size: 'lg' }),
  'rounded-botao w-full sm:w-auto',
)
const botaoNeutro = cn(buttonVariants({ variant: 'secondary' }), 'rounded-botao')

function iniciais(nome: string) {
  const partes = nome.split(' ').filter((p) => p.length > 2)
  return ((partes[0]?.[0] ?? '') + (partes.at(-1)?.[0] ?? '')).toUpperCase()
}

/** Controle só do protótipo: mostra os quatro estados que toda tela precisa ter. */
export function SeletorEstado<T extends string>({
  valor,
  opcoes,
  aoMudar,
}: {
  readonly valor: T
  readonly opcoes: readonly { valor: T; rotulo: string }[]
  readonly aoMudar: (v: T) => void
}) {
  return (
    <div className="border-input text-meta flex flex-wrap items-center gap-2 rounded-xl border border-dashed p-2">
      <span className="text-muted-foreground px-1">
        Controle do protótipo, ver estado:
      </span>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => aoMudar(o.valor)}
          className={cn(
            'rounded-botao px-3 py-1 font-medium',
            valor === o.valor
              ? 'bg-foreground text-card'
              : 'hover:bg-muted text-muted-foreground',
          )}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

function Aviso({
  icone: Icone,
  titulo,
  texto,
  acao,
}: {
  readonly icone: typeof UsersRound
  readonly titulo: string
  readonly texto: string
  readonly acao: ReactNode
}) {
  return (
    <div className="bg-card border-border rounded-cartao flex flex-col items-center border px-6 py-14 text-center">
      <span className="bg-muted mb-4 grid size-12 place-items-center rounded-full">
        <Icone className="text-muted-foreground size-6" aria-hidden />
      </span>
      <p className="text-destaque font-semibold">{titulo}</p>
      <p className="text-corpo text-muted-foreground mt-1 max-w-md">{texto}</p>
      <div className="mt-5">{acao}</div>
    </div>
  )
}

function Carregando() {
  return (
    <ul
      aria-busy="true"
      aria-label="Carregando produtores"
      className="bg-card border-border rounded-cartao divide-border divide-y border"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className="flex items-center gap-3 p-4">
          <span className="bg-muted size-10 animate-pulse rounded-full" />
          <span className="flex-1 space-y-2">
            <span className="bg-muted block h-3.5 w-48 animate-pulse rounded" />
            <span className="bg-muted block h-3 w-32 animate-pulse rounded" />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function ListaPage({
  abrirCadastro = false,
}: {
  readonly abrirCadastro?: boolean
}) {
  const [estado, setEstado] = useState<Estado>('dados')
  const [cadastroAberto, setCadastroAberto] = useState(abrirCadastro)
  const [busca, setBusca] = useState('')
  const filtrados = PRODUTORES.filter((p) =>
    p.nome.toLowerCase().includes(busca.toLowerCase()),
  )
  const total = estado === 'vazio' ? 0 : 12

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-10">
      <CadastroProdutor aberto={cadastroAberto} aoMudarAberto={setCadastroAberto} />
      <SeletorEstado valor={estado} opcoes={ESTADOS} aoMudar={setEstado} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-titulo font-semibold">Produtores</h1>
          <p className="text-corpo text-muted-foreground">
            {total === 0 ? 'Nenhum cadastrado ainda' : `${total} produtores cadastrados`}
          </p>
        </div>
        {estado !== 'vazio' && (
          <button
            type="button"
            className={botaoPrincipal}
            onClick={() => setCadastroAberto(true)}
          >
            <Plus aria-hidden />
            Cadastrar produtor
          </button>
        )}
      </div>

      {estado === 'vazio' && (
        <Aviso
          icone={UsersRound}
          titulo="Nenhum produtor cadastrado"
          texto="Comece pelo produtor: depois dele vêm as fazendas, os talhões e as recomendações."
          acao={
            <button
              type="button"
              className={botaoPrincipal}
              onClick={() => setCadastroAberto(true)}
            >
              <Plus aria-hidden />
              Cadastrar o primeiro produtor
            </button>
          }
        />
      )}

      {estado === 'erro' && (
        <Aviso
          icone={WifiOff}
          titulo="Não deu para carregar os produtores"
          texto="O servidor não respondeu. Confira a internet e tente de novo; se continuar, avise o suporte."
          acao={
            <button type="button" className={botaoNeutro}>
              Tentar de novo
            </button>
          }
        />
      )}

      {estado === 'carregando' && <Carregando />}

      {estado === 'dados' && (
        <>
          <label className="relative block">
            <span className="sr-only">Buscar produtor</span>
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2"
              aria-hidden
            />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, CPF ou CNPJ"
              className="text-corpo border-input bg-card rounded-controle focus-visible:ring-ring h-11 w-full border pr-3 pl-10 focus-visible:ring-2 focus-visible:outline-none"
            />
          </label>

          {filtrados.length === 0 ? (
            <Aviso
              icone={Search}
              titulo={`Nenhum produtor com “${busca}”`}
              texto="Confira a grafia ou busque pelo CPF/CNPJ."
              acao={
                <button
                  type="button"
                  className={botaoNeutro}
                  onClick={() => setBusca('')}
                >
                  Limpar busca
                </button>
              }
            />
          ) : (
            <div className="bg-card border-border rounded-cartao overflow-hidden border">
              <div className="text-meta text-muted-foreground border-border hidden grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_6rem_3rem] gap-4 border-b px-4 py-2.5 font-medium md:grid">
                <span>Produtor</span>
                <span>Contato</span>
                <span>Fazendas</span>
                <span className="sr-only">Ações</span>
              </div>
              <ul className="divide-border divide-y">
                {filtrados.map((p) => (
                  <li
                    key={p.id}
                    className="hover:bg-muted/50 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_6rem_3rem]"
                  >
                    <a
                      href="#ficha"
                      className="focus-visible:ring-ring rounded-controle flex min-w-0 items-center gap-3 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                      <span
                        className="bg-muted text-meta grid size-10 shrink-0 place-items-center rounded-full font-semibold"
                        aria-hidden
                      >
                        {iniciais(p.nome)}
                      </span>
                      <span className="min-w-0">
                        <span className="text-corpo block truncate font-medium">
                          {p.nome}
                        </span>
                        <span className="text-meta text-muted-foreground block tabular-nums">
                          {p.documento}
                        </span>
                      </span>
                    </a>
                    <span className="text-meta text-muted-foreground col-start-1 min-w-0 pl-13 md:col-start-auto md:pl-0">
                      <span className="text-foreground block tabular-nums">
                        {p.telefone}
                      </span>
                      <span className="hidden truncate md:block">
                        {p.email || 'Sem e-mail'}
                      </span>
                    </span>
                    <span className="text-corpo hidden tabular-nums md:block">
                      {p.fazendas === 0 ? (
                        <span className="text-muted-foreground">Nenhuma</span>
                      ) : (
                        p.fazendas
                      )}
                    </span>
                    <button
                      type="button"
                      aria-label={`Ações de ${p.nome}`}
                      className="text-muted-foreground hover:bg-muted row-span-2 row-start-1 grid size-10 place-items-center rounded-full md:row-span-1 md:row-start-auto"
                      style={{ gridColumnStart: -2 }}
                    >
                      <Ellipsis className="size-5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <nav
            aria-label="Paginação"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-meta text-muted-foreground">
              Página 1 de 2, mostrando 6 de 12
            </p>
            <div className="flex gap-2">
              <button type="button" disabled className={botaoNeutro}>
                <ChevronLeft aria-hidden />
                Anterior
              </button>
              <button type="button" className={botaoNeutro}>
                Próxima
                <ChevronRight aria-hidden />
              </button>
            </div>
          </nav>
        </>
      )}
    </div>
  )
}
