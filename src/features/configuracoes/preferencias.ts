/** Mesma chave do legado (`safraLogic_userSettings_v1`) — não perder preferência de quem já usava. */
const CHAVE = 'safraLogic_userSettings_v1'

export interface Preferencias {
  compactMode: boolean
  reducedMotion: boolean
  autoCollapseSidebar: boolean
}

const PADRAO: Preferencias = {
  compactMode: false,
  reducedMotion: false,
  autoCollapseSidebar: false,
}

export function carregarPreferencias(): Preferencias {
  try {
    const bruto = localStorage.getItem(CHAVE)
    if (!bruto) return { ...PADRAO }
    const salvas = JSON.parse(bruto) as Partial<Preferencias>
    // Campo a campo: uma opção removida (hideHeaderContext) não volta a ser gravada.
    return {
      compactMode: salvas.compactMode ?? PADRAO.compactMode,
      reducedMotion: salvas.reducedMotion ?? PADRAO.reducedMotion,
      autoCollapseSidebar: salvas.autoCollapseSidebar ?? PADRAO.autoCollapseSidebar,
    }
  } catch {
    return { ...PADRAO }
  }
}

export function salvarPreferencias(preferencias: Preferencias) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(preferencias))
  } catch {
    // localStorage cheio ou indisponível — ignora silenciosamente
  }
}

/** Aplica as 2 preferências que viram classe de `<body>` — autoCollapseSidebar não é classe, é lido direto pelo AppShell. */
export function aplicarPreferencias(preferencias: Preferencias) {
  document.body.classList.toggle('pref-compact-ui', preferencias.compactMode)
  document.body.classList.toggle('pref-reduced-motion', preferencias.reducedMotion)
}
