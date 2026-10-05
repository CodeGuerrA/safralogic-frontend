/**
 * Larguras do UI-02. Provisórias até o Carlos confirmar as 9 do card:
 * trocar aqui re-roda a suíte inteira, nada mais depende dos números.
 */
export const LARGURAS = [
  { largura: 320, altura: 568 },
  { largura: 360, altura: 740 },
  { largura: 375, altura: 667 },
  { largura: 390, altura: 844 },
  { largura: 414, altura: 896 },
  { largura: 768, altura: 1024 },
  { largura: 1024, altura: 768 },
  { largura: 1280, altura: 800 },
  { largura: 1440, altura: 900 },
]

export interface Tela {
  nome: string
  rota: string
  publica?: boolean
  /** Chaves de sessionStorage que a tela exige para não redirecionar. */
  sessao?: Record<string, string>
}

/** As 18 páginas de src/pages, com os ids que existem no modo demo (src/dev/demo.ts). */
export const TELAS: Tela[] = [
  { nome: 'login', rota: '/login', publica: true },
  { nome: 'recuperar-senha', rota: '/recuperar-senha', publica: true },
  { nome: 'redefinir-senha', rota: '/redefinir-senha', publica: true },
  {
    nome: 'definir-senha',
    rota: '/definir-senha',
    publica: true,
    sessao: { safraLogic_set_password_userId: 'demo-1' },
  },
  { nome: 'dashboard', rota: '/dashboard' },
  { nome: 'produtores', rota: '/produtores' },
  { nome: 'produtor-detalhe', rota: '/produtores/1' },
  { nome: 'fazendas', rota: '/fazendas' },
  { nome: 'fazenda-detalhe', rota: '/fazendas/10' },
  { nome: 'talhoes', rota: '/talhoes' },
  { nome: 'talhao-detalhe', rota: '/talhoes/100' },
  { nome: 'calculadora', rota: '/talhoes/100/calculadora' },
  { nome: 'historico-calculos', rota: '/talhoes/100/calculadora/historico' },
  { nome: 'revisar-laudo', rota: '/talhoes/100/laudos/1/revisar' },
  { nome: 'biblioteca', rota: '/biblioteca' },
  { nome: 'relatorios', rota: '/relatorios' },
  { nome: 'perfil', rota: '/perfil' },
  { nome: 'configuracoes', rota: '/configuracoes' },
]

const TODAS = LARGURAS.map((l) => l.largura)

/**
 * Falhas conhecidas do relatório "antes" (docs/qa/responsividade/antes/README.md).
 * Cada tela sai daqui no commit que a corrige; no fim do UI-02 o mapa fica vazio.
 */
export const PENDENTES: Record<string, number[]> = {
  dashboard: [320, 360],
  produtores: TODAS,
  fazendas: TODAS,
  talhoes: [1024],
  'historico-calculos': [320],
  biblioteca: [320, 360, 375, 390, 1024, 1280],
  relatorios: [1024, 1280],
}

/** Telas com violação AA (contraste) no relatório "antes"; saem conforme o UI-04 corrige. */
export const PENDENTES_AA = [
  'dashboard',
  'produtores',
  'produtor-detalhe',
  'fazendas',
  'fazenda-detalhe',
  'talhao-detalhe',
  'calculadora',
]
