import type { Page } from '@playwright/test'

/** Alerta no formato da API (src/api/tipos.ts), com dado de campo: nomes reais de talhão e fazenda. */
export function alertaDaApi(extra: Record<string, unknown> = {}) {
  return {
    id: 1,
    type: 'OVERDUE_OPERATION',
    severity: 'HIGH',
    message:
      'A operação de pulverização no talhão Talhão 01 estava marcada para 11/11/2026.',
    farmId: 10,
    farmName: 'Fazenda Boa Vista',
    fieldId: 101,
    fieldName: 'Talhão 01',
    operationId: 900,
    referenceDate: '2026-11-11',
    daysLate: 5,
    read: false,
    resolved: false,
    readAt: null,
    resolvedAt: null,
    createdAt: '2026-11-16T06:00:00',
    ...extra,
  }
}

/**
 * Doze alertas de tipos misturados, o pior caso da lista: seis operações atrasadas, uma delas sem talhão (viram grupo),
 * dois riscos climáticos e dois laudos (linhas soltas, abaixo de três), um talhão de nome comprido,
 * um sem talhão (excluído), um já lido e um resolvido.
 */
export function alertasMisturados() {
  const atrasadas = [5, 3, 2, 1, 8].map((dias, i) =>
    alertaDaApi({
      id: i + 1,
      fieldId: 101 + i,
      fieldName: `Talhão 0${i + 1}`,
      daysLate: dias,
      read: i === 4,
    }),
  )
  return [
    ...atrasadas,
    alertaDaApi({
      id: 6,
      type: 'WEATHER_RISK',
      severity: 'MEDIUM',
      message: 'Chuva forte prevista para amanhã pode atrasar a operação de plantio.',
      daysLate: null,
      fieldId: 201,
      fieldName:
        'Talhão da encosta norte junto ao córrego da Fazenda Santa Clara do Oeste',
      farmName: 'Fazenda Santa Clara do Oeste',
    }),
    alertaDaApi({
      id: 7,
      type: 'WEATHER_RISK',
      severity: 'MEDIUM',
      message: 'Vento acima de 10 km/h prejudica a pulverização prevista.',
      daysLate: null,
      fieldId: 202,
      fieldName: 'Talhão 07',
    }),
    alertaDaApi({
      id: 8,
      type: 'SOIL_REPORT_EXPIRED',
      severity: 'MEDIUM',
      operationId: null,
      daysLate: null,
      referenceDate: '2025-09-30',
      fieldId: 203,
      fieldName: 'Talhão 08',
      read: true,
      readAt: '2026-11-16T07:00:00',
    }),
    alertaDaApi({
      id: 9,
      type: 'SOIL_REPORT_EXPIRED',
      severity: 'MEDIUM',
      operationId: null,
      daysLate: null,
      referenceDate: '2025-08-12',
      fieldId: 204,
      fieldName: 'Talhão 09',
    }),
    alertaDaApi({ id: 10, fieldId: null, fieldName: null, farmName: null, daysLate: 1 }),
    alertaDaApi({
      id: 11,
      type: 'WEATHER_RISK',
      severity: 'MEDIUM',
      message: 'Geada prevista para a madrugada.',
      daysLate: null,
      fieldId: 205,
      fieldName: 'Talhão 11',
      resolved: true,
      read: true,
    }),
  ]
}

function base64url(objeto: unknown) {
  return Buffer.from(JSON.stringify(objeto)).toString('base64url')
}

function tokenDeTeste() {
  const payload = {
    name: 'Guilherme Rubatto',
    email: 'rubatto@safralogic.dev',
    preferred_username: 'grubatto',
    sub: 'teste-1',
    exp: Math.floor(Date.now() / 1000) + 86_400,
    realm_access: { roles: ['AGRONOMO', 'offline_access'] },
  }
  return `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url(payload)}.teste`
}

/**
 * Entra com uma sessão de teste (sem o modo demo) e responde a API de alertas com `alertas`;
 * o resto da API devolve vazio. Não toca no servidor de ninguém: a prova é do painel, não do backend.
 */
export async function prepararPainelDeAlertas(
  page: Page,
  alertas: ReturnType<typeof alertaDaApi>[],
) {
  await page.addInitScript((token) => {
    sessionStorage.setItem('safraLogic_access_token', token)
    sessionStorage.setItem('safraLogic_refresh_token', 'teste-refresh')
  }, tokenDeTeste())

  await page.route('**/api/v1/**', async (rota) => {
    const url = new URL(rota.request().url())
    const metodo = rota.request().method()
    const cabecalhos = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': '*',
      'content-type': 'application/json',
    }
    if (metodo === 'OPTIONS') return rota.fulfill({ status: 204, headers: cabecalhos })
    const corpo = (dado: unknown) =>
      rota.fulfill({ status: 200, headers: cabecalhos, body: JSON.stringify(dado) })

    if (url.pathname.endsWith('/alerts/unread-count')) {
      return corpo({ count: alertas.filter((a) => !a.read && !a.resolved).length })
    }
    if (url.pathname.endsWith('/alerts/read-all')) {
      // Com estado, como o servidor: marca todos e diz quantos mudaram.
      const mudaram = alertas.filter((a) => !a.read && !a.resolved)
      for (const a of mudaram) a.read = true
      return corpo({ updated: mudaram.length })
    }
    const umAlerta = /\/alerts\/(\d+)\/read$/.exec(url.pathname)
    if (umAlerta) {
      const alvo = alertas.find((a) => a.id === Number(umAlerta[1]))
      if (alvo) alvo.read = true
      return corpo(alvo ?? {})
    }
    if (url.pathname.endsWith('/alerts')) {
      const incluir = url.searchParams.get('includeResolved') === 'true'
      const itens = alertas.filter((a) => incluir || !a.resolved)
      return corpo({
        content: itens,
        page: { size: 20, number: 0, totalElements: itens.length, totalPages: 1 },
      })
    }
    return corpo([])
  })
}
