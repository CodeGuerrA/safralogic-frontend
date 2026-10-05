import { NavLink, Route, Routes } from 'react-router-dom'
import { Hourglass } from 'lucide-react'
import { Toaster } from 'sonner'
import { cn } from '@/lib/utils'
import { DocumentoPage } from './DocumentoPage'
import { FichaPage } from './FichaPage'
import { IdentidadePage } from './IdentidadePage'
import { ListaPage } from './ListaPage'
import { PainelPage } from './PainelPage'
import { ShellPrototipo } from './ShellPrototipo'

const PAGINAS = [
  { rota: '', rotulo: 'Identidade' },
  { rota: 'lista', rotulo: 'Lista' },
  { rota: 'ficha', rotulo: 'Ficha' },
  { rota: 'formulario', rotulo: 'Formulário' },
  { rota: 'documento', rotulo: 'Documento' },
  { rota: 'painel', rotulo: 'Painel' },
]

function ProximaRodada() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <span className="bg-muted mb-4 grid size-12 place-items-center rounded-full">
        <Hourglass className="text-muted-foreground size-6" aria-hidden />
      </span>
      <h1 className="text-secao font-semibold">Esta tela não tem protótipo próprio</h1>
      <p className="text-corpo text-muted-foreground mt-1">
        O protótipo cobre um exemplo de cada tipo de tela: lista, ficha, formulário,
        documento e painel. As outras telas seguem o mesmo padrão.
      </p>
    </div>
  )
}

/**
 * Protótipo do UI-04: só existe em desenvolvimento (ver App.tsx) e fica fora do
 * login para o Carlos abrir direto. Tudo aqui dentro usa a identidade nova
 * ([data-identidade='nova'] em index.css); o resto do app não muda até a aprovação.
 */
export default function Prototipo() {
  return (
    <div
      data-identidade="nova"
      className="bg-background text-foreground flex h-dvh flex-col"
    >
      <nav
        aria-label="Páginas do protótipo"
        className="border-border bg-foreground flex shrink-0 gap-1 overflow-x-auto px-3 py-1.5"
      >
        <span className="text-legenda text-card/70 self-center pr-2 whitespace-nowrap">
          Protótipo UI-04
        </span>
        {PAGINAS.map(({ rota, rotulo }) => (
          <NavLink
            key={rotulo}
            to={`/prototipo/${rota}`}
            end
            className={({ isActive }) =>
              cn(
                'text-meta rounded-botao px-3 py-1 font-medium whitespace-nowrap',
                isActive ? 'bg-card text-foreground' : 'text-card/80 hover:bg-card/10',
              )
            }
          >
            {rotulo}
          </NavLink>
        ))}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Routes>
          <Route index element={<IdentidadePage />} />
          <Route element={<ShellPrototipo />}>
            <Route path="lista" element={<ListaPage />} />
            <Route path="ficha" element={<FichaPage />} />
            <Route path="formulario" element={<ListaPage abrirCadastro />} />
            <Route path="documento" element={<DocumentoPage />} />
            <Route path="painel" element={<PainelPage />} />
            <Route path="*" element={<ProximaRodada />} />
          </Route>
        </Routes>
      </div>
      <Toaster
        position="bottom-center"
        toastOptions={{
          classNames: {
            toast:
              'bg-card! border-border! text-foreground! rounded-cartao! text-corpo! shadow-xl!',
            description: 'text-muted-foreground! text-meta!',
            icon: 'text-success!',
          },
        }}
      />
    </div>
  )
}
