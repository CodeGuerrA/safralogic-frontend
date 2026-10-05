import { NavLink, Route, Routes } from 'react-router-dom'
import { Hourglass } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FichaPage } from './FichaPage'
import { IdentidadePage } from './IdentidadePage'
import { ListaPage } from './ListaPage'
import { ShellPrototipo } from './ShellPrototipo'

const PAGINAS = [
  { rota: '', rotulo: 'Identidade' },
  { rota: 'lista', rotulo: 'Lista' },
  { rota: 'ficha', rotulo: 'Ficha' },
]

function ProximaRodada() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <span className="bg-muted mb-4 grid size-12 place-items-center rounded-full">
        <Hourglass className="text-muted-foreground size-6" aria-hidden />
      </span>
      <h1 className="text-secao font-semibold">Esta tela entra na próxima rodada</h1>
      <p className="text-corpo text-muted-foreground mt-1">
        Nesta rodada estão o guia, a lista de produtores e a ficha do talhão.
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
    <div data-identidade="nova" className="flex h-dvh flex-col">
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
            <Route path="*" element={<ProximaRodada />} />
          </Route>
        </Routes>
      </div>
    </div>
  )
}
