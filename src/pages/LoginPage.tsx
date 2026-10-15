import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Eye, EyeOff, Leaf, Lock, TriangleAlert, User } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useLoginForm } from '@/features/auth/useLoginForm'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import milho from '@/assets/milho.jpg'

/**
 * Chave de sessão da abertura.
 *
 * A intro completa roda UMA vez por sessão. Login é tela de uso diário:
 * abertura elaborada encanta na primeira vez e irrita na quinta. Na banca a
 * carga é sempre a primeira, então o impacto está garantido onde importa.
 */
const CHAVE_INTRO = 'safraLogic_intro_vista'

const DURACAO_INTRO = 620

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
  const semMovimento = useReducedMotion()

  const [emIntro, setEmIntro] = useState(() => {
    if (typeof sessionStorage === 'undefined') return false
    return sessionStorage.getItem(CHAVE_INTRO) !== '1'
  })

  // Com animação reduzida, a abertura não acontece: calculado, não um setState no efeito.
  const mostrarIntro = emIntro && !semMovimento

  useEffect(() => {
    if (!mostrarIntro) return
    const t = setTimeout(() => {
      sessionStorage.setItem(CHAVE_INTRO, '1')
      setEmIntro(false)
    }, DURACAO_INTRO)
    return () => clearTimeout(t)
  }, [mostrarIntro])

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  const mola = { type: 'spring' as const, stiffness: 260, damping: 30 }

  /** Título revelado linha a linha: cada linha sobe de dentro de uma máscara. */
  const linhaMascara = {
    oculto: { y: '110%' },
    visivel: (i: number) => ({
      y: '0%',
      transition: { ...mola, delay: 0.1 + i * 0.11 },
    }),
  }

  const cascata = {
    oculto: { opacity: 0, y: 14 },
    visivel: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { ...mola, delay: 0.42 + i * 0.08 },
    }),
  }

  const linhasTitulo = ['Do talhão ao relatório,', 'a safra inteira sob controle.']

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950">
      {/* Abertura: cortina escura com a marca ao centro, que depois migra para o topo */}
      <AnimatePresence>
        {mostrarIntro && (
          <motion.div
            key="cortina"
            aria-hidden
            /*
             * pointer-events-none é seguro, não estética: é um overlay de tela
             * cheia cuja remoção depende de a animação de saída terminar. Se ela
             * não terminar (aba em segundo plano, motor de animação travado), o
             * usuário ficaria com a tela bloqueada. Assim, no pior caso ele vê
             * uma cortina que não sai, mas continua conseguindo usar o login.
             */
            className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-slate-950"
            exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeInOut' } }}
          >
            <motion.div layoutId="marca-safralogic" className="flex items-center gap-4">
              <span className="grid size-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <Leaf className="size-8 text-white" aria-hidden />
              </span>
              <span className="text-4xl font-semibold tracking-tight text-white">
                SafraLogic
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fundo: foto com zoom lento (ambiente → CSS, ver ADR-8) e véus */}
      {/*
        O arquivo tem 1024x1024 e é ampliado neste painel, então perde nitidez.
        contrast/saturate devolvem parte da vida que a ampliação e os véus
        tiravam — não substituem um arquivo maior, mas ajudam bastante.
      */}
      <img
        src={milho}
        alt=""
        className="ken-burns absolute inset-0 size-full object-cover contrast-[1.12] saturate-[1.2]"
      />
      {/*
        Véus bem mais leves do que antes. Eles foram calibrados quando o cartão
        era de vidro com texto branco e precisava de fundo escuro; agora o
        cartão é sólido e opaco, então o escurecimento só precisa servir ao
        título da esquerda. Era isso que deixava a foto lavada.
      */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-slate-950/25"
        aria-hidden
      />
      {/*
        Véu lateral: escurece o lado do texto e libera o lado do cartão. Sem
        ele o contraste do título depende de que trecho da foto está atrás —
        e a foto tem áreas claras.
      */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/30 to-transparent"
        aria-hidden
      />
      {/*
        Véu de cor em verde, não azul: a foto é de milho e o verde já está lá,
        então a cor conversa com a imagem em vez de brigar. Começa transparente
        e só aparece no canto inferior direito, longe do texto — foi assim que
        o título deixou de parecer apagado.
      */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-emerald-500/12"
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-10 lg:px-10">
        <header className="flex items-center gap-3 text-white">
          {!mostrarIntro && (
            <motion.div layoutId="marca-safralogic" className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur-md">
                <Leaf className="size-5" aria-hidden />
              </span>
              <span className="text-xl font-semibold tracking-tight">SafraLogic</span>
            </motion.div>
          )}
        </header>

        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-2">
          {/* Manifesto */}
          <div className="hidden text-white lg:block">
            <h1 className="text-5xl leading-[1.05] font-bold tracking-tight xl:text-6xl">
              {linhasTitulo.map((linha, i) => (
                <span key={linha} className="block overflow-hidden pb-1">
                  <motion.span
                    custom={i}
                    variants={linhaMascara}
                    initial="oculto"
                    animate={mostrarIntro ? 'oculto' : 'visivel'}
                    className="block text-white"
                  >
                    {linha}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              custom={1}
              variants={cascata}
              initial="oculto"
              animate={mostrarIntro ? 'oculto' : 'visivel'}
              className="mt-6 max-w-md text-lg leading-relaxed text-white/70"
            >
              Visitas, operações, laudos e ciclos no mesmo lugar, com o assistente
              agronômico a um clique.
            </motion.p>

            <dl className="mt-10 flex gap-10">
              {[
                ['Talhões', 'monitorados'],
                ['Visitas', 'com foto e laudo'],
                ['Relatórios', 'em PDF'],
              ].map(([titulo, desc], i) => (
                <motion.div
                  key={titulo}
                  custom={2 + i}
                  variants={cascata}
                  initial="oculto"
                  animate={mostrarIntro ? 'oculto' : 'visivel'}
                >
                  <dt className="text-base font-semibold">{titulo}</dt>
                  <dd className="text-sm text-white/50">{desc}</dd>
                </motion.div>
              ))}
            </dl>
          </div>

          {/* Cartão de vidro */}
          <motion.div
            initial={{ opacity: 0, y: semMovimento ? 0 : 30 }}
            animate={mostrarIntro ? { opacity: 0, y: 30 } : { opacity: 1, y: 0 }}
            transition={{ ...mola, delay: 0.28 }}
            className="relative w-full justify-self-center sm:max-w-md"
          >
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
                      className="bg-destructive-subtle text-destructive-strong ring-destructive/20 text-corpo rounded-controle mt-5 flex items-start gap-2.5 px-4 py-3 ring-1"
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
                        /* Campo branco sobre cartão slate-50: invertido de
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
          </motion.div>
        </div>

        <p className="text-meta text-white/60">© 2026 SafraLogic</p>
      </div>
    </div>
  )
}
