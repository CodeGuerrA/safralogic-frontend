import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { ProtectedRoute } from '@/features/auth/ProtectedRoute'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/ui/skeleton'
import { AssistenteProvider } from '@/features/assistente/AssistenteProvider'
import { Assistente } from '@/features/assistente/Assistente'
import { Avisos } from '@/components/ui/avisos'

/*
 * Code splitting por rota. Sem isto tudo vira um bundle só: quem abre o login
 * baixa o FullCalendar (só usado no dashboard) e o TanStack Table (só nas
 * listagens). O login é a primeira tela e a que precisa abrir rápido.
 */
const LoginPage = lazy(() =>
  import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RecuperarSenhaPage = lazy(() =>
  import('@/pages/RecuperarSenhaPage').then((m) => ({ default: m.RecuperarSenhaPage })),
)
const RedefinirSenhaPage = lazy(() =>
  import('@/pages/RedefinirSenhaPage').then((m) => ({ default: m.RedefinirSenhaPage })),
)
const DefinirSenhaPage = lazy(() =>
  import('@/pages/DefinirSenhaPage').then((m) => ({ default: m.DefinirSenhaPage })),
)
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const ProdutoresPage = lazy(() =>
  import('@/pages/ProdutoresPage').then((m) => ({ default: m.ProdutoresPage })),
)
const ProdutorDetalhePage = lazy(() =>
  import('@/pages/ProdutorDetalhePage').then((m) => ({ default: m.ProdutorDetalhePage })),
)
const FazendasPage = lazy(() =>
  import('@/pages/FazendasPage').then((m) => ({ default: m.FazendasPage })),
)
const FazendaDetalhePage = lazy(() =>
  import('@/pages/FazendaDetalhePage').then((m) => ({ default: m.FazendaDetalhePage })),
)
const TalhoesPage = lazy(() =>
  import('@/pages/TalhoesPage').then((m) => ({ default: m.TalhoesPage })),
)
const TalhaoDetalhePage = lazy(() =>
  import('@/pages/TalhaoDetalhePage').then((m) => ({ default: m.TalhaoDetalhePage })),
)
const CalculadoraTalhaoPage = lazy(() =>
  import('@/pages/CalculadoraTalhaoPage').then((m) => ({
    default: m.CalculadoraTalhaoPage,
  })),
)
const HistoricoCalculosPage = lazy(() =>
  import('@/pages/HistoricoCalculosPage').then((m) => ({
    default: m.HistoricoCalculosPage,
  })),
)
const ConfirmarEmailPage = lazy(() =>
  import('@/pages/LinkDeEmailPage').then((m) => ({ default: m.ConfirmarEmailPage })),
)
const CancelarTrocaDeEmailPage = lazy(() =>
  import('@/pages/LinkDeEmailPage').then((m) => ({ default: m.CancelarTrocaDeEmailPage })),
)
const PerfilPage = lazy(() =>
  import('@/pages/PerfilPage').then((m) => ({ default: m.PerfilPage })),
)
const EstoquePage = lazy(() =>
  import('@/pages/EstoquePage').then((m) => ({ default: m.EstoquePage })),
)
const InsumoDetalhePage = lazy(() =>
  import('@/pages/InsumoDetalhePage').then((m) => ({ default: m.InsumoDetalhePage })),
)
const BibliotecaAgricolaPage = lazy(() =>
  import('@/pages/BibliotecaAgricolaPage').then((m) => ({
    default: m.BibliotecaAgricolaPage,
  })),
)
const RevisarLaudoPage = lazy(() =>
  import('@/pages/RevisarLaudoPage').then((m) => ({ default: m.RevisarLaudoPage })),
)
const AlertasPage = lazy(() =>
  import('@/pages/AlertasPage').then((m) => ({ default: m.AlertasPage })),
)
const RelatoriosPage = lazy(() =>
  import('@/pages/RelatoriosPage').then((m) => ({ default: m.RelatoriosPage })),
)
// Protótipo do UI-04: com DEV falso o Vite descarta o ramo e o chunk nem é gerado.
const Prototipo = import.meta.env.DEV ? lazy(() => import('@/prototipo/Prototipo')) : null

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Dado agronômico não muda a cada segundo; 30s evita refetch em toda navegação.
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/** Espera do carregamento da rota — esqueleto, nunca tela branca. */
function CarregandoRota() {
  return (
    <div className="space-y-4 p-2">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {/*
           * AssistenteProvider fica ACIMA das rotas de propósito: o estado da
           * conversa (e o stream em andamento) precisa sobreviver à troca de
           * página. Os próprios re-renders do provider não recriam `children`
           * (é a mesma referência vinda daqui de fora), então navegar não
           * re-renderiza por causa de token do streaming.
           */}
          <AssistenteProvider>
            <Suspense fallback={<CarregandoRota />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/recuperar-senha" element={<RecuperarSenhaPage />} />
                <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
                <Route path="/definir-senha" element={<DefinirSenhaPage />} />
                <Route path="/confirmar-email" element={<ConfirmarEmailPage />} />
                <Route
                  path="/cancelar-troca-de-email"
                  element={<CancelarTrocaDeEmailPage />}
                />
                {Prototipo && <Route path="/prototipo/*" element={<Prototipo />} />}

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/produtores" element={<ProdutoresPage />} />
                    <Route path="/produtores/:id" element={<ProdutorDetalhePage />} />
                    <Route path="/fazendas" element={<FazendasPage />} />
                    <Route path="/fazendas/:id" element={<FazendaDetalhePage />} />
                    <Route path="/talhoes" element={<TalhoesPage />} />
                    <Route path="/talhoes/:id" element={<TalhaoDetalhePage />} />
                    <Route
                      path="/talhoes/:id/calculadora"
                      element={<CalculadoraTalhaoPage />}
                    />
                    <Route
                      path="/talhoes/:id/calculadora/historico"
                      element={<HistoricoCalculosPage />}
                    />
                    <Route
                      path="/talhoes/:id/laudos/:laudoId/revisar"
                      element={<RevisarLaudoPage />}
                    />
                    <Route path="/estoque" element={<EstoquePage />} />
                    <Route path="/estoque/:id" element={<InsumoDetalhePage />} />
                    <Route path="/biblioteca" element={<BibliotecaAgricolaPage />} />
                    <Route path="/relatorios" element={<RelatoriosPage />} />
                    <Route path="/perfil" element={<PerfilPage />} />
                    <Route path="/alertas" element={<AlertasPage />} />
                  </Route>
                </Route>

                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>

            <Assistente />
            <Avisos />
          </AssistenteProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
