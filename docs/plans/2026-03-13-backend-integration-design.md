# Backend Integration Design

**Date:** 2026-03-13
**Scope:** Connect SafraLogic frontend to the real Spring Boot backend (localhost:8082)

---

## Context

The frontend is a fully mocked SPA. `ApiClient` already has `USE_MOCK: false` and `BASE_URL: http://localhost:8082/api/v1`. The backend uses OAuth2/JWT via Keycloak internally; the frontend just calls `POST /auth/login` with `{username, password}` and receives `{accessToken, refreshToken}`.

---

## Approach: DTO Adapter Layer in Services

Each service keeps its existing API surface (what pages expect). Changes are confined to the service layer — pages are not touched.

---

## Service Status

| Service | Status | Action |
|---|---|---|
| `auth-service.js` | Ready | No changes |
| `producer-service.js` | Ready | No changes |
| `property-service.js` | Ready | No changes |
| `farm-service.js` | Ready | No changes |
| `field-service.js` | Ready | No changes |
| `operation-service.js` | Ready | No changes — enums match exactly |
| `catalog-service.js` | Broken | Fix URL + add DTO mappers |
| `visit-service.js` | No backend | Stub (return `[]`) |
| `cycle-service.js` | No backend | Stub (return `[]`) |
| `soil-analysis-service.js` | No backend | Stub (return `[]`) |
| `report-service.js` | No backend | Stub (return `[]`) |
| `weather-service.js` | Local sim | No changes (no API calls) |

---

## catalog-service.js Changes

**Problem:** calls `/diagnostics` (endpoint doesn't exist in backend) and sends/receives raw fields without mapping.

**Backend endpoint:** `GET/POST/PUT/DELETE /agricultural-libraries`
**Backend shape:** `{id, name, type: PEST|DISEASE|DEFICIENCY}`
**Frontend shape:** `{id, nome, tipo: praga|doenca|deficiencia}`

**Mapper — fromBackend:**
```
PEST        → praga
DISEASE     → doenca
DEFICIENCY  → deficiencia
```

**Mapper — toBackend:**
```
praga       → PEST
doenca      → DISEASE
deficiencia → DEFICIENCY
```

**Additional:** remove `reset()` method (depended on MockBackend).

---

## Disabled Services Strategy

Services without backend equivalents are stubbed: all public methods return `Promise.resolve([])` or `Promise.resolve(null)`. Pages already handle empty arrays gracefully with empty state UI.

Affected pages:
- `field-detail.html` — visits, cycles, soil analysis tabs show empty state
- `reports.html` — shows empty report list

The dashboard is unaffected: it uses only FieldService, OperationService, ProducerService, PropertyService, and WeatherService (local simulation).

---

## What Is NOT Changing

- `api-client.js` — already configured correctly
- All 7 ready services — no changes needed
- HTML pages — no changes needed
- CSS — no changes needed
