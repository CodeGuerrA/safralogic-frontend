import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Eye, EyeOff, Leaf, Lock, TriangleAlert, User } from 'lucide-react'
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

  useEffect(() => {
    if (!emIntro) return
    if (semMovimento) {
      setEmIntro(false)
      return
    }
    const t = setTimeout(() => {
      sessionStorage.setItem(CHAVE_INTRO, '1')
      setEmIntro(false)
    }, DURACAO_INTRO)
    return () => clearTimeout(t)
  }, [emIntro, semMovimento])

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
        {emIntro && (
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
          {!emIntro && (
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
            <motion.p
              custom={0}
              variants={cascata}
              initial="oculto"
              animate={emIntro ? 'oculto' : 'visivel'}
              className="text-primary-light text-sm font-semibold tracking-[0.2em] uppercase"
            >
              Portal do agrônomo
            </motion.p>

            <h1 className="mt-5 text-5xl leading-[1.05] font-bold tracking-tight xl:text-6xl">
              {linhasTitulo.map((linha, i) => (
                <span key={linha} className="block overflow-hidden pb-1">
                  <motion.span
                    custom={i}
                    variants={linhaMascara}
                    initial="oculto"
                    animate={emIntro ? 'oculto' : 'visivel'}
                    /*
                     * As duas linhas com o mesmo gradiente: começa no verde da
                     * marca e abre para branco. Tons claros de propósito — é a
                     * maior tipografia da tela, sobre foto, e acento não pode
                     * custar legibilidade (fica em ~13-15:1 contra o fundo).
                     */
                    className="block bg-gradient-to-r from-emerald-200 via-emerald-100 to-white bg-clip-text text-transparent"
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
              animate={emIntro ? 'oculto' : 'visivel'}
              className="mt-6 max-w-md text-lg leading-relaxed text-white/70"
            >
              Visitas, operações, análise de solo e ciclos — reunidos no mesmo lugar, com
              o assistente agronômico a um clique.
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
                  animate={emIntro ? 'oculto' : 'visivel'}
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
            animate={emIntro ? { opacity: 0, y: 30 } : { opacity: 1, y: 0 }}
            transition={{ ...mola, delay: 0.28 }}
            className="group relative w-full justify-self-center sm:max-w-md"
          >
            {/* Halo verde por trás do cartão, que responde ao hover */}
            <div
              aria-hidden
              className="absolute -inset-0.5 rounded-[1.15rem] bg-gradient-to-br from-emerald-400/40 via-emerald-300/10 to-transparent opacity-60 blur-[3px] transition-opacity duration-500 group-hover:opacity-100"
            />

            {/* Feixes percorrendo a borda (animação em CSS, ver index.css) */}
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-px overflow-hidden rounded-2xl"
            >
              <span className="feixe-topo" />
              <span className="feixe-direita" />
              <span className="feixe-base" />
              <span className="feixe-esquerda" />
            </div>

            {/*
              Cartão branco sólido. Ao sair do vidro, TODO texto de dentro
              precisou trocar de cor: era branco sobre escuro e sumiria por
              completo sobre o branco. Aqui tudo usa os tokens claros
              (--foreground, --muted-foreground, --destructive-strong), que já
              são os mesmos do resto do sistema.
            */}
            <div className="bg-background border-border relative overflow-hidden rounded-2xl border p-8 shadow-2xl">
              {/* Trama diagonal quase imperceptível — em preto agora, não branco */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-[0.025]"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, black 0.5px, transparent 0.5px), linear-gradient(45deg, black 0.5px, transparent 0.5px)',
                  backgroundSize: '28px 28px',
                }}
              />

              <div className="relative">
                <h2 className="text-foreground text-2xl font-bold">Bem-vindo de volta</h2>
                <p className="text-muted-foreground mt-1.5 text-sm">
                  Entre para gerenciar suas operações.
                </p>

                <AnimatePresence>
                  {erroApi && (
                    <motion.div
                      role="alert"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mt-5 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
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
                      <p id="erro-username" className="text-destructive text-xs">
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
                        className="bg-card pr-10 pl-9"
                        invalid={!!errors.password}
                        aria-describedby={errors.password ? 'erro-password' : undefined}
                        {...register('password')}
                      />
                      <button
                        type="button"
                        onClick={alternarSenha}
                        aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2 rounded p-1.5 transition-colors"
                      >
                        {mostrarSenha ? (
                          <EyeOff className="size-4" aria-hidden />
                        ) : (
                          <Eye className="size-4" aria-hidden />
                        )}
                      </button>
                    </div>
                    {errors.password && (
                      <p id="erro-password" className="text-destructive text-xs">
                        {errors.password.message}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Link
                      to="/recuperar-senha"
                      className="text-primary hover:text-primary-hover text-sm font-semibold transition-colors"
                    >
                      Recuperar senha?
                    </Link>
                  </div>

                  <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.985 }}>
                    <Button
                      type="submit"
                      size="lg"
                      loading={isSubmitting}
                      className="w-full"
                    >
                      {isSubmitting ? 'Entrando...' : 'Entrar na plataforma'}
                      {!isSubmitting && <ArrowRight className="opacity-80" aria-hidden />}
                    </Button>
                  </motion.div>
                </form>
              </div>
            </div>
          </motion.div>
        </div>

        <p className="text-sm text-white/40">© 2026 SafraLogic</p>
      </div>
    </div>
  )
}
