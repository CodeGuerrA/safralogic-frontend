import { NavLink, Route, Routes } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { IdentidadePage } from './IdentidadePage'

const PAGINAS = [{ rota: '', rotulo: 'Identidade', elemento: <IdentidadePage /> }]

/**
 * Protótipo do UI-04: só existe em desenvolvimento (ver App.tsx) e fica fora do
 * login para o Carlos abrir direto. Tudo aqui dentro usa a identidade nova
 * ([data-identidade='nova'] em index.css); o resto do app não muda até a aprovação.
 */
export default function Prototipo() {
  return (
    <div data-identidade="nova" className="min-h-screen">
      <nav
        aria-label="Páginas do protótipo"
        className="border-border bg-card sticky top-0 z-10 flex gap-1 overflow-x-auto border-b px-4 py-2"
      >
        {PAGINAS.map(({ rota, rotulo }) => (
          <NavLink
            key={rotulo}
            to={`/prototipo/${rota}`}
            end
            className={({ isActive }) =>
              cn(
                'text-meta rounded-botao px-3 py-1.5 font-medium whitespace-nowrap',
                isActive
                  ? 'bg-foreground text-card'
                  : 'text-muted-foreground hover:bg-muted',
              )
            }
          >
            {rotulo}
          </NavLink>
        ))}
      </nav>
      <Routes>
        {PAGINAS.map(({ rota, rotulo, elemento }) => (
          <Route
            key={rotulo}
            path={rota === '' ? undefined : rota}
            index={rota === ''}
            element={elemento}
          />
        ))}
      </Routes>
    </div>
  )
}
