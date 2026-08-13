import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, setSessionExpiredHandler } from './client'
import { getAccessToken, setTokens } from './tokens'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('client', () => {
  beforeEach(() => {
    sessionStorage.clear()
    setSessionExpiredHandler(null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('extrai o content de uma página do Spring', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ content: [{ id: 1 }], totalElements: 1 }),
    )

    await expect(api.get('/fields')).resolves.toEqual([{ id: 1 }])
  })

  it('não envia Authorization em endpoint público', async () => {
    setTokens('token-antigo')
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ accessToken: 'novo' }))

    await api.post('/auth/login', { username: 'a', password: 'b' })

    const headers = fetchSpy.mock.calls[0]?.[1]?.headers as Record<string, string>
    expect(headers.Authorization).toBeUndefined()
  })

  it('usa messages[] do AdvancedErrorResponse na mensagem de erro', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ status: 400, messages: ['Área é obrigatória.'] }, 400),
    )

    await expect(api.post('/fields', {})).rejects.toThrow('Área é obrigatória.')
  })

  it('dispara UM só refresh para várias requisições que tomam 401 juntas', async () => {
    setTokens('expirado', 'refresh-valido')

    let refreshCalls = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)

      if (url.includes('/auth/refresh-token')) {
        refreshCalls += 1
        // Latência real: é durante esta janela que as concorrentes chegam.
        await new Promise((r) => setTimeout(r, 20))
        return jsonResponse({ accessToken: 'novo', refreshToken: 'novo-refresh' })
      }

      // 401 enquanto o token ainda é o expirado; 200 depois da renovação.
      return getAccessToken() === 'expirado'
        ? jsonResponse({ error: 'expirado' }, 401)
        : jsonResponse([{ id: 1 }])
    })

    const resultados = await Promise.all([
      api.get('/fields'),
      api.get('/farms'),
      api.get('/producers'),
    ])

    expect(refreshCalls).toBe(1)
    expect(resultados).toEqual([[{ id: 1 }], [{ id: 1 }], [{ id: 1 }]])
    expect(getAccessToken()).toBe('novo')
  })

  it('limpa a sessão e avisa quando o refresh falha', async () => {
    setTokens('expirado', 'refresh-morto')
    const aoExpirar = vi.fn()
    setSessionExpiredHandler(aoExpirar)

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      String(input).includes('/auth/refresh-token')
        ? jsonResponse({ error: 'invalid_grant' }, 400)
        : jsonResponse({ error: 'expirado' }, 401),
    )

    await expect(api.get('/fields')).rejects.toBeInstanceOf(ApiError)
    expect(aoExpirar).toHaveBeenCalledOnce()
    expect(getAccessToken()).toBeNull()
  })
})
