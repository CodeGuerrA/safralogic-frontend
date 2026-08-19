# Localização da fazenda (React) — Plano de implementação

> ## ⚠️ Já executado — leia isto antes do resto
>
> Este documento é o plano **como foi escrito antes de implementar**, mantido
> como registro da decisão. Quatro pontos dele **não descrevem mais o código**.
> O texto original foi preservado de propósito (reescrever plano apaga o
> histórico), mas não o use como referência do que existe hoje:
>
> 1. **Layout da localização na página** (§"Decisão de layout" e a Task 5
>    inteira). O plano optou por mostrar a coordenada como linha de texto no
>    `<dl>`, sem miniatura, e registrou a escolha como reversível "se fizer
>    falta". Fez falta: o pedido foi o card completo da versão vanilla. Hoje
>    existem `LocalizacaoCard` + `LocalizacaoPreview` (card próprio, selo de
>    status, prévia do mapa, coordenada), e a linha do `<dl>` foi **removida**
>    para a coordenada não aparecer duas vezes na mesma tela.
> 2. **Zoom da prévia.** O plano reaproveitava `ZOOM_POI = 18` em tudo. Medindo
>    tiles do OSM, z18 sobre coordenada rural devolve PNG vazio (103 bytes) —
>    o "mapa em branco" que motivou a correção. A prévia usa `ZOOM_PREVIEW =
>    14`; o picker segue em 18. Números no comentário de `centroideUf.ts`.
> 3. **Ícone do marcador sob bundler** (§"Ajuste a confirmar", Task 4). O plano
>    previu que `L.Icon.Default.mergeOptions` resolveria. Não resolve sozinho:
>    o `_getIconUrl` herdado continua rodando a autodetecção e prefixa o
>    caminho detectado no `iconUrl` já absoluto, gerando 404. É preciso apagar
>    o método herdado antes. O ajuste vive em `iconeLeaflet.ts`.
> 4. **Atribuição do OpenStreetMap.** O plano seguia o vanilla, que passava
>    `attributionControl: false`. Mantida na prévia: a licença ODbL exige o
>    crédito visível de quem exibe os tiles.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para executar este plano tarefa por tarefa. Steps usam sintaxe de checkbox (`- [ ]`) para rastreamento.

**Goal:** Portar o seletor de localização geográfica da fazenda (implementado ontem na versão vanilla) para o app React do PR #1, seguindo os padrões já estabelecidos naquele codebase — não forçando o padrão antigo por cima.

**Architecture:** `react-leaflet` (React 19-compatible, confirmado) para o mapa; estado local manual + `react-hook-form`/`zod` para o formulário, mesmo padrão de `useFazendaForm.ts` — **sem** `useMutation` do TanStack, que não é usado em nenhum lugar deste codebase. Endpoint reutilizado sem mudança: `PATCH /farms/{id}/location`, já implementado e commitado no backend (`feat/farm-geolocation-sp1`).

**Tech Stack:** React 19.2.8, TypeScript, Vite, TanStack Query 5 (leitura), React Hook Form 7 + Zod 3, Radix Dialog (via `@/components/ui/dialog`), `react-leaflet` + `leaflet` (novos).

**Spec:** o design original está em `safralogic-backend/docs/plans/2026-08-17-farm-geolocation-sp1-design.md` (§3.2 coordenada opcional, §3.4 endpoint dedicado, §3.5 lat/lon juntas). Este plano porta a UI vanilla já aprovada (`safralogic-frontend` branch `feat/farm-location-picker`, arquivo `js/pages/property-detail-location.js`) para React — as decisões de produto (geolocalização como ponto de partida, zoom 18 pra POI, fallback por centróide de UF, OSM sem chave) já foram validadas ontem e **não são re-abertas aqui**, só re-implementadas no framework novo.

## Global Constraints

- **Não usar `useMutation`** — nenhum arquivo do codebase usa; seguir o padrão manual (`useState` + try/catch + `queryClient.invalidateQueries`) de `useFazendaForm.ts`.
- **Não sobrecarregar o botão "Editar" existente** (`FazendaDetalhePage.tsx`, abre `FazendaFormDialog`) — localização é ação separada, mesma separação PATCH/PUT que o backend já impõe. Trigger próprio.
- **Coordenada é sempre opcional** — `Fazenda.latitude`/`longitude` em TypeScript são `number | null`, nunca obrigatórios.
- **Faixas válidas:** latitude `-90..90`, longitude `-180..180`, inclusive nas pontas — mesma regra do backend (`Farm.updateLocation`, já valida lá; o frontend valida na borda por UX, não por segurança).
- **Zoom inicial 18** ao centralizar por geolocalização ou coordenada salva — o estilo padrão do OSM só desenha rótulo de POI a partir de z17+ (decisão já tomada e testada ontem).
- **Tile provider: OpenStreetMap padrão** (`tile.openstreetmap.org`), sem chave. CARTO foi testado e descartado — acesso a `basemaps.cartocdn.com` é restrito a clientes enterprise/non-profit, não é gratuito para uso comercial (confirmado em `CartoDB/basemap-styles/LICENSE.md`).
- **Geolocalização nunca salva sozinha** — só posiciona o pino; salvar exige clique explícito em "Salvar localização".
- **Arraste do pino não é único caminho de entrada** — inputs numéricos de lat/lon são o equivalente de teclado (WCAG SC 2.1.1), sincronizados nos dois sentidos com o marcador.
- **Nomes de arquivo/variável em português**, mesmo idioma do resto do codebase (`Fazenda`, `atualizarFazenda`, `useFazendaForm` etc.) — a mesma convenção vale para os arquivos novos.
- **Testes:** todo componente/hook novo ganha `.test.tsx`/`.test.ts` ao lado, mesmo padrão de `FazendaFormDialog.test.tsx`. Vitest + React Testing Library, via `renderComProviders` de `src/test/render.tsx`.

---

## File Structure

```
src/
├── api/
│   ├── tipos.ts                                    [MOD] +latitude +longitude em Fazenda
│   └── recursos.ts                                 [MOD] +AtualizarLocalizacaoPayload +atualizarLocalizacaoFazenda
├── features/
│   └── fazendas/
│       ├── useLocalizacaoForm.ts                    [NOVO] estado/submit, espelha useFazendaForm.ts
│       ├── useLocalizacaoForm.test.ts               [NOVO]
│       ├── LocalizacaoMapaPicker.tsx                 [NOVO] mapa interativo (react-leaflet)
│       ├── LocalizacaoMapaPicker.test.tsx            [NOVO]
│       ├── LocalizacaoDialog.tsx                     [NOVO] Dialog + form, espelha FazendaFormDialog.tsx
│       └── LocalizacaoDialog.test.tsx                 [NOVO]
└── pages/
    ├── FazendaDetalhePage.tsx                        [MOD] +dt/dd Localização no <dl>, +trigger do dialog
    └── FazendaDetalhePage.test.tsx                    [MOD] +cenário de localização

package.json                                          [MOD] +leaflet +react-leaflet +@types/leaflet
```

**Decisão de layout, registrada porque diverge da versão vanilla:** na versão HTML antiga, o card de Localização tinha um preview de mapa em miniatura (thumbnail Leaflet não-interativo). Aqui, o card de dados da fazenda (`<Card><dl>`) é compacto e só-texto — "Cidade/UF" e "Talhões" são texto simples, sem miniatura visual. Para não quebrar esse ritmo, a linha de Localização mostra **texto** ("−13.452134, −56.089201" com ícone `MapPin`, mesmo padrão de Cidade/UF) em vez de mapa embutido; o mapa só aparece dentro do dialog de edição. Reversível: se você preferir a miniatura, é trocar o `<dd>` por um `<div className="h-40">` com `react-leaflet` não-interativo — fica pra depois se fizer falta.

---

### Task 1: Tipos e camada de API

**Files:**
- Modify: `src/api/tipos.ts`
- Modify: `src/api/recursos.ts`
- Test: não há arquivo de teste dedicado para `tipos.ts`/`recursos.ts` no codebase atual (confirmado: `recursos.ts` não tem `.test.ts` companheiro — os testes cobrem via `FazendaFormDialog.test.tsx` e afins, testando o comportamento observável). Este plano segue o mesmo padrão: a cobertura desta task vem dos testes de `useLocalizacaoForm.test.ts` (Task 3), que exercitam `atualizarLocalizacaoFazenda` de ponta a ponta com fetch mockado.

**Interfaces:**
- Consumes: nada (primeira task)
- Produces: `Fazenda.latitude: number | null`, `Fazenda.longitude: number | null`; `AtualizarLocalizacaoPayload { latitude: number; longitude: number }`; `atualizarLocalizacaoFazenda(id: number, payload: AtualizarLocalizacaoPayload): Promise<Fazenda>`

- [ ] **Step 1: Estender o tipo `Fazenda`**

Em `src/api/tipos.ts`, dentro da interface `Fazenda` (linhas 19-27 confirmadas por leitura direta):

```typescript
export interface Fazenda {
  id: number
  producerId: number
  name: string
  city: string | null
  state: string | null
  /** Vem pronto do backend (FarmResponse.fieldCount) — não conte no cliente. */
  fieldCount: number
  latitude: number | null
  longitude: number | null
}
```

- [ ] **Step 2: Estender `FazendaApi` e o mapper `paraFazenda`**

Em `src/api/recursos.ts`, a interface `FazendaApi` (linhas 82-89) e o mapper `paraFazenda` (linhas 91-98):

```typescript
interface FazendaApi {
  id: number
  producerId: number
  name: string
  city?: string | null
  state?: string | null
  fieldCount?: number | null
  latitude?: number | null
  longitude?: number | null
}

const paraFazenda = (f: FazendaApi): Fazenda => ({
  id: f.id,
  producerId: f.producerId,
  name: f.name,
  city: f.city ?? null,
  state: f.state ?? null,
  fieldCount: f.fieldCount ?? 0,
  latitude: f.latitude ?? null,
  longitude: f.longitude ?? null,
})
```

- [ ] **Step 3: Adicionar `AtualizarLocalizacaoPayload` e `atualizarLocalizacaoFazenda`**

Logo após `excluirFazenda` (linha 131-133 confirmadas), no mesmo bloco `// ── Fazendas ──`:

```typescript
export interface AtualizarLocalizacaoPayload {
  latitude: number
  longitude: number
}

/**
 * PATCH dedicado, separado de atualizarFazenda (PUT): marcar a localização
 * no mapa é ação distinta de editar nome/cidade/UF — mesma separação que o
 * backend já impõe entre PATCH /farms/{id}/location e PUT /farms/{id}.
 */
export async function atualizarLocalizacaoFazenda(
  id: number,
  dados: AtualizarLocalizacaoPayload,
): Promise<Fazenda> {
  const atualizada = await api.patch<FazendaApi>(`/farms/${id}/location`, dados)
  return paraFazenda(atualizada)
}
```

- [ ] **Step 4: Confirmar que o projeto compila**

```bash
cd /Users/carlosgarcia/projetos/safralogic-frontend && npx tsc --noEmit
```

Esperado: `0` erros. Como `Fazenda.latitude`/`longitude` são novos campos **não opcionais na interface** (mas com tipo `| null`), qualquer lugar que já construa um objeto `Fazenda` manualmente sem esses campos vai quebrar a compilação — é esperado que isso aponte pra `FazendaFormDialog.test.tsx` ou fixtures de teste que montem `Fazenda` à mão; ajustar essas fixtures adicionando `latitude: null, longitude: null` faz parte deste step.

- [ ] **Step 5: Commit** *(só com autorização do Carlos)*

```bash
git add src/api/tipos.ts src/api/recursos.ts
git commit -m "feat(fazendas): adiciona latitude/longitude ao tipo e a camada de API"
```

---

### Task 2: Instalar `leaflet` e `react-leaflet`

**Files:**
- Modify: `package.json`, `package-lock.json`

**Interfaces:**
- Consumes: nada
- Produces: import `react-leaflet` (`MapContainer`, `TileLayer`, `Marker`, `useMapEvents`) e `leaflet` (`L.latLng`, ícone default) disponíveis nas próximas tasks.

- [ ] **Step 1: Instalar**

```bash
cd /Users/carlosgarcia/projetos/safralogic-frontend
npm install leaflet react-leaflet
npm install -D @types/leaflet
```

- [ ] **Step 2: Confirmar compatibilidade com React 19**

```bash
npm ls react-leaflet leaflet react
```

Esperado: sem `UNMET PEER DEPENDENCY` para `react`/`react-dom`. Confirmado antes de instalar: `react-leaflet` v5 declara `react: ^19.0.0` como peer — [github.com/PaulLeCam/react-leaflet](https://github.com/PaulLeCam/react-leaflet), via web search — e este projeto está em `react: ^19.2.8` (`package.json` atual).

- [ ] **Step 3: Importar o CSS do Leaflet**

O `react-leaflet` não injeta o CSS sozinho — sem ele os tiles quebram/desalinham (mesma classe de bug do CDN que já vimos ontem, agora do lado do bundler). Adicionar em `src/main.tsx` (ou o entrypoint real — confirmar o nome exato do arquivo antes de editar, `git show pr-1-review:src/main.tsx` se existir), junto dos outros imports de CSS global:

```typescript
import 'leaflet/dist/leaflet.css'
```

- [ ] **Step 4: Rodar a suíte para garantir que nada quebrou com a dependência nova**

```bash
npm run test -- --run
```

Esperado: mesma contagem de testes de antes, todos verdes.

- [ ] **Step 5: Commit** *(só com autorização do Carlos)*

```bash
git add package.json package-lock.json src/main.tsx
git commit -m "chore(fazendas): adiciona react-leaflet para o seletor de localizacao"
```

> **Nota:** este é o único commit deste plano que toca `package.json`/`package-lock.json` — mantenha-o isolado (não misture com nenhuma outra task), pela regra de "um commit, um assunto": se o pacote precisar ser revertido por algum motivo (conflito de versão, bundle size), reverter só este commit não deve levar nenhuma lógica de negócio junto.

---

### Task 3: `useLocalizacaoForm` — estado e submissão

**Files:**
- Create: `src/features/fazendas/useLocalizacaoForm.ts`
- Test: `src/features/fazendas/useLocalizacaoForm.test.ts`

**Interfaces:**
- Consumes: `atualizarLocalizacaoFazenda` (Task 1), tipo `Fazenda` (Task 1)
- Produces: hook `useLocalizacaoForm(fazenda: Fazenda, aberto: boolean, aoSucesso: (f: Fazenda) => void)` retornando `{ latitude: number | null, longitude: number | null, definirCoordenada: (lat: number, lon: number) => void, salvar: () => Promise<void>, salvando: boolean, erroApi: string | null }`

**Por que não usar `react-hook-form` aqui:** ao contrário de `useFazendaForm` (campos de texto digitados), a fonte primária de lat/lon é a **interação com o mapa** (drag/click), não digitação — os inputs numéricos são um caminho secundário de teclado. Um `useState` simples de `{ latitude, longitude }` sincronizado nos dois sentidos (mapa → state → inputs, inputs → state → mapa) é mais direto que forçar isso pelo `Controller` do RHF. Mantém o MESMO padrão de estado manual (`salvando`/`erroApi`) que `useFazendaForm` usa para a chamada à API — só a camada de captura de valor é mais simples porque não há validação de texto livre envolvida.

- [ ] **Step 1: Escrever o teste que falha**

```typescript
// src/features/fazendas/useLocalizacaoForm.test.ts
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useLocalizacaoForm } from './useLocalizacaoForm'
import * as recursos from '@/api/recursos'
import { ApiError } from '@/api/client'
import type { Fazenda } from '@/api/tipos'

const fazendaBase: Fazenda = {
  id: 1,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Uberlândia',
  state: 'MG',
  fieldCount: 0,
  latitude: null,
  longitude: null,
}

function wrapper({ children }: { readonly children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

describe('useLocalizacaoForm', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('define a coordenada e reflete no estado', () => {
    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, () => {}),
      { wrapper },
    )

    act(() => {
      result.current.definirCoordenada(-13.452134, -56.089201)
    })

    expect(result.current.latitude).toBe(-13.452134)
    expect(result.current.longitude).toBe(-56.089201)
  })

  it('salva a localizacao e chama aoSucesso com o resultado', async () => {
    const fazendaAtualizada: Fazenda = { ...fazendaBase, latitude: -13.452134, longitude: -56.089201 }
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockResolvedValue(fazendaAtualizada)
    const aoSucesso = vi.fn()

    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, aoSucesso),
      { wrapper },
    )

    act(() => {
      result.current.definirCoordenada(-13.452134, -56.089201)
    })

    await act(async () => {
      await result.current.salvar()
    })

    expect(recursos.atualizarLocalizacaoFazenda).toHaveBeenCalledWith(1, {
      latitude: -13.452134,
      longitude: -56.089201,
    })
    await waitFor(() => expect(aoSucesso).toHaveBeenCalledWith(fazendaAtualizada))
  })

  it('sem coordenada definida, salvar nao chama a API e marca erro', async () => {
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda')
    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, () => {}),
      { wrapper },
    )

    await act(async () => {
      await result.current.salvar()
    })

    expect(recursos.atualizarLocalizacaoFazenda).not.toHaveBeenCalled()
    expect(result.current.erroApi).toBe('Marque um ponto no mapa ou informe latitude e longitude.')
  })

  it('erro da API vira mensagem legivel', async () => {
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockRejectedValue(
      new ApiError('Latitude deve estar entre -90 e 90 graus.', 400),
    )
    const { result } = renderHook(
      () => useLocalizacaoForm(fazendaBase, true, () => {}),
      { wrapper },
    )

    act(() => {
      result.current.definirCoordenada(999, -56.089201)
    })

    await act(async () => {
      await result.current.salvar()
    })

    expect(result.current.erroApi).toBe('Latitude deve estar entre -90 e 90 graus.')
  })
})
```

- [ ] **Step 2: Rodar e confirmar que falha**

```bash
npm run test -- --run useLocalizacaoForm
```

Esperado: falha de compilação/import — `useLocalizacaoForm` não existe.

- [ ] **Step 3: Implementar o hook**

```typescript
// src/features/fazendas/useLocalizacaoForm.ts
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'
import { atualizarLocalizacaoFazenda } from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'

/**
 * Estado e submissão do seletor de localização. Ao contrário de
 * useFazendaForm, a fonte primária do valor é a interação com o mapa
 * (drag/click), não digitação — por isso um useState simples em vez de
 * react-hook-form, mas o mesmo padrão manual de submit/erro do resto do
 * codebase (sem useMutation, que não é usado em nenhum outro lugar aqui).
 */
export function useLocalizacaoForm(
  fazenda: Fazenda,
  aberto: boolean,
  aoSucesso: (f: Fazenda) => void,
) {
  const queryClient = useQueryClient()
  const [latitude, setLatitude] = useState<number | null>(fazenda.latitude)
  const [longitude, setLongitude] = useState<number | null>(fazenda.longitude)
  const [salvando, setSalvando] = useState(false)
  const [erroApi, setErroApi] = useState<string | null>(null)

  // Mesmo motivo de useFazendaForm: o diálogo não desmonta, só o conteúdo do
  // Radix — reabrir precisa resincronizar com o valor atual da fazenda.
  useEffect(() => {
    setLatitude(fazenda.latitude)
    setLongitude(fazenda.longitude)
    setErroApi(null)
  }, [fazenda, aberto])

  function definirCoordenada(lat: number, lon: number) {
    setLatitude(lat)
    setLongitude(lon)
  }

  async function salvar() {
    if (latitude === null || longitude === null) {
      setErroApi('Marque um ponto no mapa ou informe latitude e longitude.')
      return
    }

    setSalvando(true)
    setErroApi(null)
    try {
      const resultado = await atualizarLocalizacaoFazenda(fazenda.id, { latitude, longitude })
      await queryClient.invalidateQueries({ queryKey: ['fazendas'] })
      aoSucesso(resultado)
    } catch (error) {
      setErroApi(
        error instanceof ApiError ? error.message : 'Não foi possível salvar a localização.',
      )
    } finally {
      setSalvando(false)
    }
  }

  return { latitude, longitude, definirCoordenada, salvar, salvando, erroApi }
}
```

- [ ] **Step 4: Rodar e confirmar que passa**

```bash
npm run test -- --run useLocalizacaoForm
```

Esperado: 4/4 verdes.

- [ ] **Step 5: Commit** *(só com autorização do Carlos)*

```bash
git add src/features/fazendas/useLocalizacaoForm.ts src/features/fazendas/useLocalizacaoForm.test.ts
git commit -m "feat(fazendas): hook de estado e submissao da localizacao"
```

---

### Task 4: `LocalizacaoMapaPicker` — o mapa interativo

**Files:**
- Create: `src/features/fazendas/LocalizacaoMapaPicker.tsx`
- Test: `src/features/fazendas/LocalizacaoMapaPicker.test.tsx`

**Interfaces:**
- Consumes: `leaflet`/`react-leaflet` (Task 2)
- Produces: componente `<LocalizacaoMapaPicker latitude={number | null} longitude={number | null} estadoUf={string | null} aoMudarCoordenada={(lat, lon) => void} />`

**Decisões portadas da versão vanilla (já validadas ontem, não re-abertas):**
- Zoom inicial **18** quando há coordenada; centróide de UF quando não há; centro do Brasil como último fallback.
- Ao montar sem coordenada, tenta `navigator.geolocation.getCurrentPosition` (`enableHighAccuracy: true, timeout: 8000, maximumAge: 0`) antes do centróide — só posiciona, nunca salva sozinho.
- Tile provider: OpenStreetMap padrão, sem chave.
- Clique no mapa e arraste do marcador chamam `aoMudarCoordenada` — os inputs numéricos (Task 5, fora deste componente) são o caminho de teclado equivalente.

- [ ] **Step 1: Escrever o teste que falha**

```typescript
// src/features/fazendas/LocalizacaoMapaPicker.test.tsx
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LocalizacaoMapaPicker } from './LocalizacaoMapaPicker'

// react-leaflet exige um container com dimensões reais (getBoundingClientRect),
// que o jsdom não calcula — mockar o suficiente pra montar sem lançar.
vi.mock('react-leaflet', async () => {
  const real = await vi.importActual<typeof import('react-leaflet')>('react-leaflet')
  return {
    ...real,
    MapContainer: ({ children }: { readonly children?: React.ReactNode }) => (
      <div data-testid="mapa-mock">{children}</div>
    ),
  }
})

describe('LocalizacaoMapaPicker', () => {
  it('renderiza o container do mapa', () => {
    render(
      <LocalizacaoMapaPicker
        latitude={null}
        longitude={null}
        estadoUf="MT"
        aoMudarCoordenada={vi.fn()}
      />,
    )
    expect(screen.getByTestId('mapa-mock')).toBeInTheDocument()
  })

  it('tem rotulo acessivel explicando a interacao', () => {
    render(
      <LocalizacaoMapaPicker
        latitude={-13.452134}
        longitude={-56.089201}
        estadoUf="MT"
        aoMudarCoordenada={vi.fn()}
      />,
    )
    expect(
      screen.getByLabelText(/mapa para marcar a localização da fazenda/i),
    ).toBeInTheDocument()
  })
})
```

> **Nota honesta:** testar drag/click de marcador Leaflet em jsdom é notoriamente frágil (não há layout real, `getBoundingClientRect` é mockado) — por isso este teste cobre só render + acessibilidade, não a interação de arrastar. A cobertura da LÓGICA de resolução de centro/zoom (centróide de UF, fallback Brasil) fica melhor como função pura testável separadamente — ver Step 3.

- [ ] **Step 2: Rodar e confirmar que falha**

```bash
npm run test -- --run LocalizacaoMapaPicker
```

Esperado: falha de import — componente não existe.

- [ ] **Step 3: Extrair a lógica de centro/zoom como função pura (facilmente testável)**

```typescript
// src/features/fazendas/centroideUf.ts
// Centroides aproximados por UF — usados SOMENTE como câmera inicial do mapa
// quando a fazenda ainda não tem coordenada própria. Nunca são salvos como
// localização: só o pino movido pelo usuário é persistido. Portado de
// property-detail-location.js (versão vanilla), mesmos valores.
const UF_CENTROIDS: Record<string, [number, number]> = {
  AC: [-9.0238, -70.812], AL: [-9.5713, -36.782], AP: [1.4148, -51.7754],
  AM: [-3.4168, -65.8561], BA: [-12.5797, -41.7007], CE: [-5.4984, -39.3206],
  DF: [-15.7998, -47.8645], ES: [-19.1834, -40.3089], GO: [-15.827, -49.8362],
  MA: [-4.9609, -45.2744], MT: [-12.6819, -56.9211], MS: [-20.7722, -54.7852],
  MG: [-18.5122, -44.555], PA: [-3.9014, -52.4788], PB: [-7.24, -36.782],
  PR: [-24.8932, -51.4386], PE: [-8.8137, -36.9541], PI: [-7.7183, -42.7289],
  RJ: [-22.2469, -42.5165], RN: [-5.4026, -36.9541], RS: [-30.0346, -51.2177],
  RO: [-10.9472, -62.8182], RR: [1.9981, -61.33], SC: [-27.2423, -50.2189],
  SP: [-22.19, -48.79], SE: [-10.5741, -37.3857], TO: [-10.1753, -48.2982],
}
const CENTRO_BRASIL: [number, number] = [-14.235, -51.9253]

export const ZOOM_POI = 18
const ZOOM_ESTADO = 6
const ZOOM_PAIS = 4

export interface CentroInicial {
  centro: [number, number]
  zoom: number
  temLocalizacao: boolean
}

export function resolverCentroInicial(
  latitude: number | null,
  longitude: number | null,
  estadoUf: string | null,
): CentroInicial {
  if (latitude !== null && longitude !== null) {
    return { centro: [latitude, longitude], zoom: ZOOM_POI, temLocalizacao: true }
  }
  const centroide = estadoUf ? UF_CENTROIDS[estadoUf.toUpperCase()] : undefined
  if (centroide) {
    return { centro: centroide, zoom: ZOOM_ESTADO, temLocalizacao: false }
  }
  return { centro: CENTRO_BRASIL, zoom: ZOOM_PAIS, temLocalizacao: false }
}
```

```typescript
// src/features/fazendas/centroideUf.test.ts
import { describe, expect, it } from 'vitest'
import { resolverCentroInicial, ZOOM_POI } from './centroideUf'

describe('resolverCentroInicial', () => {
  it('prioriza a coordenada salva quando existe', () => {
    const resultado = resolverCentroInicial(-13.452134, -56.089201, 'MG')
    expect(resultado).toEqual({
      centro: [-13.452134, -56.089201],
      zoom: ZOOM_POI,
      temLocalizacao: true,
    })
  })

  it('cai no centroide da UF quando nao ha coordenada', () => {
    const resultado = resolverCentroInicial(null, null, 'MT')
    expect(resultado.centro).toEqual([-12.6819, -56.9211])
    expect(resultado.temLocalizacao).toBe(false)
  })

  it('cai no centro do Brasil quando nao ha UF reconhecida', () => {
    const resultado = resolverCentroInicial(null, null, null)
    expect(resultado.centro).toEqual([-14.235, -51.9253])
  })
})
```

- [ ] **Step 4: Implementar o componente**

```typescript
// src/features/fazendas/LocalizacaoMapaPicker.tsx
import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { resolverCentroInicial, ZOOM_POI } from './centroideUf'

interface LocalizacaoMapaPickerProps {
  readonly latitude: number | null
  readonly longitude: number | null
  readonly estadoUf: string | null
  readonly aoMudarCoordenada: (lat: number, lon: number) => void
}

function MarcadorArrastavel({
  posicao,
  aoMudarCoordenada,
}: {
  readonly posicao: [number, number]
  readonly aoMudarCoordenada: (lat: number, lon: number) => void
}) {
  const map = useMap()
  const marcadorRef = useRef<L.Marker>(null)

  useMapEvents({
    click(e) {
      aoMudarCoordenada(e.latlng.lat, e.latlng.lng)
    },
  })

  return (
    <Marker
      position={posicao}
      draggable
      ref={marcadorRef}
      eventHandlers={{
        dragend: () => {
          const marcador = marcadorRef.current
          if (!marcador) return
          const { lat, lng } = marcador.getLatLng()
          aoMudarCoordenada(lat, lng)
          map.panTo([lat, lng])
        },
      }}
    />
  )
}

/**
 * Mapa interativo para marcar a localização da fazenda. Sem coordenada
 * salva, tenta a posição atual do dispositivo antes do centróide da UF — só
 * posiciona o pino, nunca salva sozinho (salvar exige clique explícito no
 * diálogo pai). Mesmas decisões da versão vanilla (property-detail-location.js),
 * portadas para react-leaflet.
 */
export function LocalizacaoMapaPicker({
  latitude,
  longitude,
  estadoUf,
  aoMudarCoordenada,
}: LocalizacaoMapaPickerProps) {
  const { centro, zoom, temLocalizacao } = resolverCentroInicial(latitude, longitude, estadoUf)
  const tentouGeolocalizacao = useRef(false)

  useEffect(() => {
    if (temLocalizacao || tentouGeolocalizacao.current || !navigator.geolocation) return
    tentouGeolocalizacao.current = true

    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        aoMudarCoordenada(posicao.coords.latitude, posicao.coords.longitude)
      },
      () => {
        // Permissão negada, indisponível ou timeout: mantém o fallback de
        // UF/Brasil já usado no centro inicial. Negar geolocalização é
        // escolha normal do usuário — sem alarmar.
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temLocalizacao])

  const posicaoMarcador: [number, number] | null =
    latitude !== null && longitude !== null ? [latitude, longitude] : null

  return (
    <div
      className="h-80 w-full overflow-hidden rounded-lg border"
      role="application"
      aria-label="Mapa para marcar a localização da fazenda. Arraste o pino ou clique no mapa para posicioná-lo."
    >
      <MapContainer center={centro} zoom={zoom} className="h-full w-full">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        {posicaoMarcador && (
          <MarcadorArrastavel posicao={posicaoMarcador} aoMudarCoordenada={aoMudarCoordenada} />
        )}
      </MapContainer>
    </div>
  )
}
```

> **Ajuste a confirmar durante a implementação:** o ícone default do Leaflet (`marker-icon.png`) depende de resolução de asset que quebra sob bundlers (Webpack/Vite) — é um problema DIFERENTE do que investiguei ontem para o CDN puro (aquele não se aplica aqui, MAS este é um caso novo, específico de bundler, que não verifiquei ainda). Antes de considerar esta task pronta, testar visualmente se o marcador aparece; se não aparecer, o fix padrão é reatribuir `L.Icon.Default.mergeOptions` com os assets importados via `import icon from 'leaflet/dist/images/marker-icon.png'` — pesquisar o padrão atual (context7/web search) nesse momento, não adivinhar agora.

- [ ] **Step 5: Rodar e confirmar que passa**

```bash
npm run test -- --run LocalizacaoMapaPicker centroideUf
```

Esperado: todos verdes.

- [ ] **Step 6: Commit** *(só com autorização do Carlos)*

```bash
git add src/features/fazendas/centroideUf.ts src/features/fazendas/centroideUf.test.ts src/features/fazendas/LocalizacaoMapaPicker.tsx src/features/fazendas/LocalizacaoMapaPicker.test.tsx
git commit -m "feat(fazendas): mapa interativo para marcar a localizacao"
```

---

### Task 5: `LocalizacaoDialog` — diálogo com mapa + inputs

**Files:**
- Create: `src/features/fazendas/LocalizacaoDialog.tsx`
- Test: `src/features/fazendas/LocalizacaoDialog.test.tsx`

**Interfaces:**
- Consumes: `useLocalizacaoForm` (Task 3), `LocalizacaoMapaPicker` (Task 4)
- Produces: componente `<LocalizacaoDialog aberto={boolean} aoMudarAberto={(v) => void} fazenda={Fazenda} aoSalvar={(f) => void} />`

- [ ] **Step 1: Escrever o teste que falha**

```typescript
// src/features/fazendas/LocalizacaoDialog.test.tsx
import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderComProviders } from '@/test/render'
import { LocalizacaoDialog } from './LocalizacaoDialog'
import * as recursos from '@/api/recursos'
import type { Fazenda } from '@/api/tipos'

vi.mock('react-leaflet', async () => {
  const real = await vi.importActual<typeof import('react-leaflet')>('react-leaflet')
  return { ...real, MapContainer: ({ children }: { readonly children?: React.ReactNode }) => <div>{children}</div> }
})

const fazenda: Fazenda = {
  id: 1,
  producerId: 1,
  name: 'Fazenda Boa Vista',
  city: 'Uberlândia',
  state: 'MG',
  fieldCount: 0,
  latitude: null,
  longitude: null,
}

describe('LocalizacaoDialog', () => {
  it('salva a coordenada digitada manualmente nos inputs', async () => {
    const fazendaComLocalizacao = { ...fazenda, latitude: -13.452134, longitude: -56.089201 }
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockResolvedValue(fazendaComLocalizacao)
    const aoSalvar = vi.fn()
    const user = userEvent.setup()

    renderComProviders(
      <LocalizacaoDialog aberto aoMudarAberto={vi.fn()} fazenda={fazenda} aoSalvar={aoSalvar} />,
    )

    await user.type(screen.getByLabelText(/latitude/i), '-13.452134')
    await user.type(screen.getByLabelText(/longitude/i), '-56.089201')
    await user.click(screen.getByRole('button', { name: /salvar localização/i }))

    await waitFor(() =>
      expect(recursos.atualizarLocalizacaoFazenda).toHaveBeenCalledWith(1, {
        latitude: -13.452134,
        longitude: -56.089201,
      }),
    )
    expect(aoSalvar).toHaveBeenCalledWith(fazendaComLocalizacao)
  })

  it('mostra o erro da API sem fechar o dialogo', async () => {
    vi.spyOn(recursos, 'atualizarLocalizacaoFazenda').mockRejectedValue(
      new Error('Não foi possível salvar a localização.'),
    )
    const aoMudarAberto = vi.fn()
    const user = userEvent.setup()

    renderComProviders(
      <LocalizacaoDialog aberto aoMudarAberto={aoMudarAberto} fazenda={fazenda} aoSalvar={vi.fn()} />,
    )

    await user.type(screen.getByLabelText(/latitude/i), '-13.452134')
    await user.type(screen.getByLabelText(/longitude/i), '-56.089201')
    await user.click(screen.getByRole('button', { name: /salvar localização/i }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível salvar a localização.'),
    )
    expect(aoMudarAberto).not.toHaveBeenCalledWith(false)
  })
})
```

- [ ] **Step 2: Rodar e confirmar que falha**

```bash
npm run test -- --run LocalizacaoDialog
```

Esperado: falha de import — componente não existe.

- [ ] **Step 3: Implementar, espelhando a estrutura de `FazendaFormDialog.tsx`**

```typescript
// src/features/fazendas/LocalizacaoDialog.tsx
import { TriangleAlert } from 'lucide-react'
import type { Fazenda } from '@/api/tipos'
import { useLocalizacaoForm } from './useLocalizacaoForm'
import { LocalizacaoMapaPicker } from './LocalizacaoMapaPicker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface LocalizacaoDialogProps {
  readonly aberto: boolean
  readonly aoMudarAberto: (aberto: boolean) => void
  readonly fazenda: Fazenda
  readonly aoSalvar: (fazenda: Fazenda) => void
}

export function LocalizacaoDialog({
  aberto,
  aoMudarAberto,
  fazenda,
  aoSalvar,
}: LocalizacaoDialogProps) {
  const { latitude, longitude, definirCoordenada, salvar, salvando, erroApi } =
    useLocalizacaoForm(fazenda, aberto, (resultado) => {
      aoMudarAberto(false)
      aoSalvar(resultado)
    })

  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Localização da fazenda</DialogTitle>
          <DialogDescription>
            Tentamos centralizar no seu local atual automaticamente. Se não for exato,
            arraste o pino, clique no mapa, ou digite a coordenada diretamente nos campos abaixo.
          </DialogDescription>
        </DialogHeader>

        {erroApi && (
          <div
            role="alert"
            className="bg-destructive-subtle text-destructive-strong ring-destructive/20 mt-2 flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ring-1"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{erroApi}</span>
          </div>
        )}

        <LocalizacaoMapaPicker
          latitude={latitude}
          longitude={longitude}
          estadoUf={fazenda.state}
          aoMudarCoordenada={definirCoordenada}
        />

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="localizacao-latitude">Latitude</Label>
            <Input
              id="localizacao-latitude"
              type="number"
              step="any"
              min={-90}
              max={90}
              value={latitude ?? ''}
              onChange={(e) => {
                const lat = e.target.valueAsNumber
                if (!Number.isNaN(lat)) definirCoordenada(lat, longitude ?? 0)
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="localizacao-longitude">Longitude</Label>
            <Input
              id="localizacao-longitude"
              type="number"
              step="any"
              min={-180}
              max={180}
              value={longitude ?? ''}
              onChange={(e) => {
                const lon = e.target.valueAsNumber
                if (!Number.isNaN(lon)) definirCoordenada(latitude ?? 0, lon)
              }}
            />
          </div>
        </div>

        <DialogFooter className="mt-5">
          <Button type="button" variant="secondary" onClick={() => aoMudarAberto(false)}>
            Cancelar
          </Button>
          <Button type="button" loading={salvando} onClick={() => void salvar()}>
            Salvar localização
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

> **Risco a verificar na implementação, não assumido aqui:** o par de inputs numéricos usa `latitude ?? 0`/`longitude ?? 0` como fallback ao editar só um dos dois campos antes do outro existir. Isso é aceitável para digitação manual (o usuário preenche os dois antes de salvar; `salvar()` já bloqueia com `latitude === null || longitude === null` vindo do estado real, não do fallback do input) — mas vale um teste manual explícito digitando só longitude primeiro, pra confirmar que não cria uma coordenada `(0, x)` fantasma no mapa antes do usuário terminar.

- [ ] **Step 4: Rodar e confirmar que passa**

```bash
npm run test -- --run LocalizacaoDialog
```

Esperado: 2/2 verdes.

- [ ] **Step 5: Commit** *(só com autorização do Carlos)*

```bash
git add src/features/fazendas/LocalizacaoDialog.tsx src/features/fazendas/LocalizacaoDialog.test.tsx
git commit -m "feat(fazendas): dialogo de localizacao com mapa e inputs de coordenada"
```

---

### Task 6: Integrar em `FazendaDetalhePage`

**Files:**
- Modify: `src/pages/FazendaDetalhePage.tsx`
- Modify: `src/pages/FazendaDetalhePage.test.tsx`

**Interfaces:**
- Consumes: `LocalizacaoDialog` (Task 5)

- [ ] **Step 1: Escrever o teste que falha**

Adicionar ao arquivo de teste existente (consultar `FazendaDetalhePage.test.tsx` real para o padrão exato de setup/mock antes de escrever — este plano não teve acesso ao conteúdo desse arquivo, só ao da página; **não inventar a estrutura do teste existente, ler primeiro**):

```typescript
it('abre o dialogo de localizacao ao clicar em marcar localizacao', async () => {
  const user = userEvent.setup()
  // ...setup consistente com os outros testes deste arquivo (mock de listarFazendas etc)...

  await user.click(screen.getByRole('button', { name: /marcar localização/i }))
  expect(screen.getByRole('dialog', { name: /localização da fazenda/i })).toBeInTheDocument()
})
```

- [ ] **Step 2: Rodar e confirmar que falha**

```bash
npm run test -- --run FazendaDetalhePage
```

- [ ] **Step 3: Adicionar o estado, o dt/dd, e o dialog**

No corpo do componente `FazendaDetalhePage`, junto dos outros `useState` de diálogo (`editarAberto`, `novoTalhaoAberto`, `excluirAberto`):

```typescript
const [localizacaoAberto, setLocalizacaoAberto] = useState(false)
```

No `<dl>` (confirmado por leitura: linhas ~166-180 do arquivo real), adicionar um terceiro `<div>` depois do de "Talhões":

```tsx
<div>
  <dt className="text-muted-foreground text-xs">Localização</dt>
  <dd>
    {fazenda!.latitude !== null && fazenda!.longitude !== null ? (
      <span className="inline-flex items-center gap-1.5">
        <MapPin className="size-3.5 shrink-0" aria-hidden />
        <span className="tabular-nums">
          {fazenda!.latitude.toFixed(6)}, {fazenda!.longitude.toFixed(6)}
        </span>
      </span>
    ) : (
      <span className="text-muted-foreground">Não definida</span>
    )}
    {' '}
    <Button
      variant="link"
      size="sm"
      className="h-auto p-0"
      onClick={() => setLocalizacaoAberto(true)}
    >
      {fazenda!.latitude !== null ? 'Editar' : 'Marcar localização'}
    </Button>
  </dd>
</div>
```

(`MapPin` já está importado no topo do arquivo — reaproveitado, não é import novo.)

No bloco final, junto dos outros diálogos (`FazendaFormDialog`, `TalhaoFormDialog`, `ConfirmacaoExclusao`):

```tsx
<LocalizacaoDialog
  aberto={localizacaoAberto}
  aoMudarAberto={setLocalizacaoAberto}
  fazenda={fazenda}
  aoSalvar={() => {}}
/>
```

E o import:

```typescript
import { LocalizacaoDialog } from '@/features/fazendas/LocalizacaoDialog'
```

> **Por que `aoSalvar={() => {}}` vazio, igual ao `FazendaFormDialog` já existente:** o hook já chama `queryClient.invalidateQueries({ queryKey: ['fazendas'] })` internamente — o `useQueries` desta página re-busca sozinho e `fazenda` (derivado de `fazendas.data?.find(...)`) atualiza na próxima renderização. Mesmo padrão que `FazendaFormDialog` já usa aqui (linha confirmada: `aoSalvar={() => {}}`), não é original deste plano.

- [ ] **Step 4: Rodar e confirmar que passa**

```bash
npm run test -- --run FazendaDetalhePage
```

- [ ] **Step 5: Rodar a suíte completa**

```bash
npm run test -- --run
npx tsc --noEmit
```

Esperado: todos os testes verdes, zero erro de tipo.

- [ ] **Step 6: Commit** *(só com autorização do Carlos)*

```bash
git add src/pages/FazendaDetalhePage.tsx src/pages/FazendaDetalhePage.test.tsx
git commit -m "feat(fazendas): integra o seletor de localizacao na pagina de detalhe"
```

---

## Fluxograma — ponta a ponta (mesma linguagem visual de ontem)

```
Agrônomo abre a fazenda em FazendaDetalhePage
   |
   v
useQueries([fazendas, produtores, talhoes]) resolve
   |
   +-- fazenda.latitude/longitude != null? --SIM--> <dd> mostra coordenada + botao "Editar"
   |                                        --NAO--> <dd> mostra "Não definida" + botao "Marcar localização"
   |
   v
Clique no botao --> setLocalizacaoAberto(true) --> <LocalizacaoDialog aberto>
   |
   v
useLocalizacaoForm sincroniza estado com fazenda.latitude/longitude atual
   |
   v
<LocalizacaoMapaPicker> monta
   |
   +-- temLocalizacao (coordenada ja salva)? --SIM--> centra em [lat,lon] zoom 18, marcador la
   |
   +-- NAO --> centra no centroide da UF (zoom 6) OU Brasil (zoom 4) PRIMEIRO
   |             |
   |             v
   |           navigator.geolocation.getCurrentPosition
   |             |
   |             +-- sucesso --> aoMudarCoordenada(lat,lon) --> marcador aparece, mapa centra ali (zoom 18)
   |             +-- negado/timeout/indisponivel --> mantem o fallback de UF/Brasil, sem alarmar
   |
   v
Usuario ajusta (arrasta pino OU clica no mapa OU digita nos inputs) --> aoMudarCoordenada
   |
   v
Clique em "Salvar localização"
   |
   +-- latitude ou longitude ainda null? --SIM--> erroApi "Marque um ponto no mapa..." (alert, dialogo fica aberto)
   |
   +-- NAO --> atualizarLocalizacaoFazenda(id, {lat,lon})
                 |
                 +-- PATCH /farms/{id}/location
                 |     |
                 |     +-- 400 (fora de faixa)? --> ApiError.message vira erroApi, dialogo fica aberto
                 |     +-- 404 (outro dono/inexistente)? --> ApiError.message vira erroApi
                 |     +-- 200 --> queryClient.invalidateQueries(['fazendas'])
                 |                   |
                 |                   v
                 |                 aoMudarAberto(false) --> dialogo fecha
                 |                   |
                 |                   v
                 |                 useQueries refaz fetch --> fazenda.latitude/longitude atualizados
                 |                   |
                 |                   v
                 |                 <dd> re-renderiza com a nova coordenada


━━━━━━━━━━━━ O QUE NAO MUDA ━━━━━━━━━━━━

FazendaFormDialog (editar nome/cidade/UF)  -> intocado, PUT /farms/{id} continua igual
Botao "Editar" do topo da pagina            -> continua abrindo SO o FazendaFormDialog
TalhaoFormDialog / ConfirmacaoExclusao      -> intocados
Backend (PATCH /farms/{id}/location)        -> intocado, ja commitado em feat/farm-geolocation-sp1
```

---

## Self-review

**1. Cobertura da spec:** as 6 constraints do backend (§3.2 opcional, §3.4 endpoint dedicado, §3.5 lat/lon juntas) mapeiam para: Task 1 (`number | null`), Task 1 (endpoint próprio, não sobrecarrega `atualizarFazenda`), Task 3 (`salvar()` bloqueia se qualquer um dos dois for null). As decisões de UX de ontem (zoom 18, geolocalização como ponto de partida, OSM sem chave) estão todas na Task 4, citadas com a razão original. Sem lacunas.

**2. Placeholders:** nenhum "implementar depois". Os dois pontos marcados como "a confirmar durante a implementação" (ícone default do Leaflet sob bundler; fallback `?? 0` nos inputs) são riscos reais **nomeados com o que fazer**, não trabalho adiado silenciosamente — o primeiro tem instrução explícita de pesquisar (context7/web search) no momento, o segundo tem o teste manual exato a rodar.

**3. Consistência de tipos:** `Fazenda.latitude/longitude: number | null` idêntico em Task 1, 3, 4, 5, 6. `AtualizarLocalizacaoPayload` usado igual em Task 1 e 3. `LocalizacaoMapaPicker` e `useLocalizacaoForm` com a mesma assinatura de `aoMudarCoordenada`/`definirCoordenada` (`(lat: number, lon: number) => void`) nas Tasks 3, 4 e 5.

**4. Limite declarado:** não li o conteúdo real de `FazendaDetalhePage.test.tsx` (só descobri que existe, via `git show pr-1-review:src/features/fazendas/` listagem do fork anterior) — a Task 6 diz explicitamente para ler esse arquivo antes de escrever o teste novo, em vez de inventar a estrutura de mock. Também não abri `src/main.tsx` para confirmar o nome exato do entrypoint (Task 2, Step 3) — marcado para confirmar no momento.
