/**
 * As 9 larguras do método do Carlos (14/10/2026), que substituem as provisórias de 06/10:
 * - 320, 375, 390 e 430: celulares;
 * - 768 e 1024: tablets (1024 é onde a barra lateral aparece, breakpoint lg);
 * - 1280, 1440 e 1920: notebooks e monitores.
 * Trocar aqui re-roda a suíte inteira; nada mais depende dos números.
 */
export const LARGURAS = [
  { largura: 320, altura: 568 },
  { largura: 375, altura: 667 },
  { largura: 390, altura: 844 },
  { largura: 430, altura: 932 },
  { largura: 768, altura: 1024 },
  { largura: 1024, altura: 768 },
  { largura: 1280, altura: 800 },
  { largura: 1440, altura: 900 },
  { largura: 1920, altura: 1080 },
]

/** Uma largura de celular e uma de computador: AA, protótipo e prints de antes/depois. */
export const CELULAR = 390
export const COMPUTADOR = 1440

export interface Tela {
  nome: string
  rota: string
  publica?: boolean
  /** Chaves de sessionStorage que a tela exige para não redirecionar. */
  sessao?: Record<string, string>
}

/** As 18 páginas de src/pages (mais a visão do mês do agendamento), com os ids do modo demo (src/dev/demo.ts). */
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
  // A visão do mês (calendário) é a mesma página, mas outro layout: entra na suíte também.
  { nome: 'dashboard-agenda', rota: '/dashboard?visao=agenda' },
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

/**
 * Falhas conhecidas do relatório "antes" (docs/qa/responsividade/antes/README.md).
 * Vazio desde 09/10/2026: o UI-01 resolveu o botão flutuante (5 telas), a agenda do
 * protótipo resolveu o calendário do dashboard (320, 360) e o cabeçalho das páginas do
 * talhão resolveu o histórico (320). Falha nova aqui é regressão: corrigir, não listar.
 */
export const PENDENTES: Record<string, number[]> = {
  /*
   * 14/10/2026: com o calendário do mês como tela inicial, cada operação vira uma pílula
   * de ~30 px num dia de ~45 px de largura; não cabe o alvo de 44 px. Pede outro desenho
   * no celular (ex.: tocar no dia e listar as operações dele), decisão de tela do Carlos.
   */
  dashboard: [320, 375, 390, 430, 768],
}

/**
 * Telas com violação AA (contraste) no relatório "antes". Vazio desde 09/10/2026: paleta
 * (UI-01), avatar neutro, tipo de operação em ponto + texto escuro, pílulas do calendário
 * com texto escuro e a tecla da calculadora sem opacidade. Mesma regra: falha nova é
 * regressão.
 */
export const PENDENTES_AA: string[] = []
