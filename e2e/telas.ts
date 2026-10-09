/**
 * Larguras do UI-02, decididas em 06/10/2026 pela pesquisa (Carlos não tinha a lista):
 * - 320: a WCAG 2.1 (1.4.10, Reflow, nível AA) exige o conteúdo usável nessa largura;
 * - 360, 390, 414: celulares mais usados no Brasil (StatCounter, set/2026: 360x800, 390x844,
 *   414x896; 384 e 412 ficam cobertos entre eles);
 * - 800: tablet em pé mais usado no Brasil (800x1280);
 * - 1024: onde a barra lateral aparece (breakpoint lg), a borda que mais falhou no "antes";
 * - 1280: tablet deitado mais usado (1280x800) e o breakpoint xl;
 * - 1366 e 1920: notebook e monitor mais usados no Brasil (13% e 34%).
 * Trocar aqui re-roda a suíte inteira; nada mais depende dos números.
 */
export const LARGURAS = [
  { largura: 320, altura: 568 },
  { largura: 360, altura: 800 },
  { largura: 390, altura: 844 },
  { largura: 414, altura: 896 },
  { largura: 800, altura: 1280 },
  { largura: 1024, altura: 768 },
  { largura: 1280, altura: 800 },
  { largura: 1366, altura: 768 },
  { largura: 1920, altura: 1080 },
]

/** Uma largura de celular e uma de computador: AA, protótipo e prints de antes/depois. */
export const CELULAR = 390
export const COMPUTADOR = 1366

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
  { nome: 'dashboard-mes', rota: '/dashboard?visao=mes' },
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
 * Cada tela sai daqui no commit que a corrige; no fim do UI-02 o mapa fica vazio.
 */
export const PENDENTES: Record<string, number[]> = {
  // UI-01 tirou o botão flutuante do assistente e resolveu 5 telas de uma vez.
  'historico-calculos': [320], // conteúdo com 332px
}

/**
 * Telas com violação AA (contraste) no relatório "antes"; saem conforme o UI-04 corrige.
 * Já saíram: produtor-detalhe e fazenda-detalhe (paleta, UI-01), produtores e fazendas
 * (avatar neutro), talhao-detalhe (tipo de operação em ponto + texto escuro), dashboard
 * (agenda do protótipo e pílulas do calendário com texto escuro). Resta o texto a 85% de
 * opacidade na calculadora.
 */
export const PENDENTES_AA = ['calculadora']
