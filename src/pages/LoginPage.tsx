import { Link, Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, EyeOff, Lock, TriangleAlert, User } from 'lucide-react'
import { SimboloSafraLogic } from '@/components/layout/MarcaSafraLogic'
import { useAuth } from '@/features/auth/useAuth'
import { useLoginForm } from '@/features/auth/useLoginForm'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import milho from '@/assets/milho.jpg'

export function LoginPage() {
  const { isAuthenticated } = useAuth()
  const {
    register,
    errors,
    isSubmitting,
    onSubmit,
    mostrarSenha,
    alternarSenha,
    erroApi,
  } = useLoginForm()

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  const linhasTitulo = ['Do talhão ao relatório,', 'a safra inteira sob controle.']

  return (
    <div className="bg-sidebar relative min-h-dvh overflow-hidden">
      {/* Fundo: foto parada e véus */}
      {/*
        O arquivo tem 1024x1024 e é ampliado neste painel, então perde nitidez.
        contrast/saturate devolvem parte da vida que a ampliação e os véus
        tiravam — não substituem um arquivo maior, mas ajudam bastante.
      */}
      <img
        src={milho}
        alt=""
        className="absolute inset-0 size-full object-cover contrast-[1.12] saturate-[1.2]"
      />
      {/*
        Véus na cor da moldura (--sidebar), a mesma do menu e do topo do sistema: o login e o
        lado de dentro falam a mesma cor. Bem mais leves do que antes. Eles foram calibrados quando o cartão
        era de vidro com texto branco e precisava de fundo escuro; agora o
        cartão é sólido e opaco, então o escurecimento só precisa servir ao
        título da esquerda. Era isso que deixava a foto lavada.
      */}
      <div
        className="from-sidebar/95 via-sidebar/55 to-sidebar/55 absolute inset-0 bg-gradient-to-t"
        aria-hidden
      />
      {/*
        Véu lateral: escurece o lado do texto e libera o lado do cartão. Sem
        ele o contraste do título depende de que trecho da foto está atrás —
        e a foto tem áreas claras.
      */}
      <div
        className="from-sidebar/85 via-sidebar/55 absolute inset-0 bg-gradient-to-r to-transparent"
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-10 lg:px-10">
        <header className="text-sidebar-foreground flex items-center gap-3">
          <span className="bg-sidebar-selecionado text-sidebar-active rounded-controle grid size-10 place-items-center">
            <SimboloSafraLogic />
          </span>
          <span className="text-xl font-semibold tracking-tight">SafraLogic</span>
        </header>

        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-2">
          {/* Manifesto */}
          <div className="text-sidebar-foreground hidden lg:block">
            <h1 className="text-5xl leading-[1.05] font-bold tracking-tight xl:text-6xl">
              {linhasTitulo.map((linha) => (
                <span key={linha} className="block pb-1">
                  {linha}
                </span>
              ))}
            </h1>

            <p className="text-sidebar-muted mt-6 max-w-md text-lg leading-relaxed">
              Visitas, operações, laudos e ciclos no mesmo lugar, com o assistente
              agronômico a um clique.
            </p>

            <dl className="mt-10 flex gap-10">
              {[
                ['Talhões', 'monitorados'],
                ['Visitas', 'com foto e laudo'],
                ['Relatórios', 'em PDF'],
              ].map(([titulo, desc]) => (
                <div key={titulo}>
                  <dt className="text-base font-semibold">{titulo}</dt>
                  <dd className="text-sidebar-muted text-sm">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Cartão de entrada */}
          <div className="relative w-full justify-self-center sm:max-w-md">
            {/*
              Cartão branco sólido. Ao sair do vidro, TODO texto de dentro
              precisou trocar de cor: era branco sobre escuro e sumiria por
              completo sobre o branco. Aqui tudo usa os tokens claros
              (--foreground, --muted-foreground, --destructive-strong), que já
              são os mesmos do resto do sistema.
            */}
            <div className="bg-background border-border rounded-modal relative overflow-hidden border p-6 shadow-2xl sm:p-8">
              <div className="relative">
                <h2 className="text-secao text-foreground font-semibold">
                  Entrar no SafraLogic
                </h2>
                <p className="text-corpo text-muted-foreground mt-1">
                  Use o usuário e a senha que você recebeu.
                </p>

                <AnimatePresence>
                  {erroApi && (
                    <motion.div
                      role="alert"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="bg-destructive-subtle text-destructive-strong border-destructive/20 text-corpo rounded-controle mt-5 flex items-start gap-2.5 px-4 py-3 border"
                    >
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span>{erroApi}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="username">Usuário</Label>
                    <div className="relative">
                      <User
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                        aria-hidden
                      />
                      <Input
                        id="username"
                        autoComplete="username"
                        /* Campo branco sobre cartão claro (--background): invertido de
                           propósito, para o campo se destacar do cartão. */
                        className="bg-card pl-9"
                        invalid={!!errors.username}
                        aria-describedby={errors.username ? 'erro-username' : undefined}
                        {...register('username')}
                      />
                    </div>
                    {errors.username && (
                      <p
                        id="erro-username"
                        className="text-meta text-destructive-strong font-medium"
                      >
                        {errors.username.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Senha</Label>
                    <div className="relative">
                      <Lock
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                        aria-hidden
                      />
                      <Input
                        id="password"
                        type={mostrarSenha ? 'text' : 'password'}
                        autoComplete="current-password"
                        className="bg-card pr-12 pl-9"
                        invalid={!!errors.password}
                        aria-describedby={errors.password ? 'erro-password' : undefined}
                        {...register('password')}
                      />
                      <button
                        type="button"
                        onClick={alternarSenha}
                        aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded transition-colors"
                      >
                        {mostrarSenha ? (
                          <EyeOff className="size-4" aria-hidden />
                        ) : (
                          <Eye className="size-4" aria-hidden />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p
                        id="erro-password"
                        className="text-meta text-destructive-strong font-medium"
                      >
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Link
                      to="/recuperar-senha"
                      className="text-primary hover:text-primary-hover text-meta font-semibold transition-colors max-lg:inline-flex max-lg:min-h-11 max-lg:items-center"
                    >
                      Esqueci minha senha
                    </Link>
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    loading={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting ? 'Entrando...' : 'Entrar'}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>

        <p className="text-meta text-sidebar-muted">© 2026 SafraLogic</p>
      </div>
    </div>
  )
}
