import type { ZarcDaOperacao } from '@/api/tipos'
import { descricaoDoDecendio } from './decendios'
import { portariaEscrita } from './janela'

/** O veredito curto do ZARC sobre a data do plantio, como ficou na gravação da operação. */
function vereditoDoZarc(zarc: ZarcDaOperacao): string {
  switch (zarc.status) {
    case 'IN_WINDOW':
      return zarc.riskPercent
        ? `Dentro da janela, risco de perda de ${zarc.riskPercent}%`
        : 'Dentro da janela'
    case 'OUT_OF_WINDOW':
      return 'Fora da janela'
    case 'UNAVAILABLE':
      return 'Sem janela para avaliar'
    case 'PLAN_MISSING':
      return 'Safra sem plano de plantio'
  }
}

/**
 * As linhas do ZARC no detalhe de uma operação de plantio: o veredito, o decêndio e a portaria,
 * cada um com o seu rótulo. Sem retrato (outros tipos, ZARC fora do ar), nenhuma linha.
 */
export function linhasDoZarcDaOperacao(
  zarc: ZarcDaOperacao | null | undefined,
): { rotulo: string; valor: string }[] {
  if (!zarc) return []
  return [
    { rotulo: 'ZARC', valor: vereditoDoZarc(zarc) },
    {
      rotulo: 'Decêndio',
      valor: zarc.decendio ? descricaoDoDecendio(zarc.decendio) : '',
    },
    { rotulo: 'Portaria', valor: zarc.ordinance ? portariaEscrita(zarc.ordinance) : '' },
  ]
}
