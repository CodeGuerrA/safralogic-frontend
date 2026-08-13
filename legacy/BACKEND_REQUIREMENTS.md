# SafraLogic — Requisitos de Backend Pendentes

Com base na análise da arquitetura do Frontend (`js/services/modules/*` e `mock-backend.js`), este documento detalha as APIs, endpoints e estruturas de dados que ainda precisam ser implementados no backend (Spring Boot) para que a integração fique 100% funcional.

As entidades `Producers` (Produtores), `Farms` (Fazendas) e `Fields` (Talhões) já estão implementadas. Seguem as entidades restantes:

---

## 1. Visitas Técnicas (Visits)
Registra o monitoramento a campo, incluindo fotos e diagnósticos de pragas/doenças.

**Endpoints Necessários:**
- `GET /api/v1/visits` (Suporte à paginação)
- `GET /api/v1/visits/{id}`
- `GET /api/v1/fields/{fieldId}/visits` (Lista histórico de visitas do talhão)
- `POST /api/v1/fields/{fieldId}/visits` (Cria vinculando ao talhão)
- `PUT /api/v1/visits/{id}`
- `DELETE /api/v1/visits/{id}`

**Estrutura de Dados (DTO / Entity):**
- `id` (Long/UUID)
- `fieldId` (Long - FK)
- `cycleId` (Long - FK, Safra a qual a visita pertence)
- `title` (String)
- `date` (LocalDate)
- `horaInicio` / `horaFim` (LocalTime)
- `diagnostico` (String/Enum: 'good', 'attention', 'critical')
- `atividades` (Text)
- `proximasEtapas` (Text)
- `diagnosticos` (List<Objeto> contendo pragas/doenças identificadas)
- `fotos` (List<String> URLs de arquivos anexados)

---

## 2. Operações Agrícolas (Operations)
Controle de maquinário, plantio, pulverizações, adubação e colheita.

**Endpoints Necessários:**
- `GET /api/v1/operations`
- `GET /api/v1/operations/{id}`
- `GET /api/v1/fields/{fieldId}/operations`
- `POST /api/v1/operations` (fieldId enviado no Payload)
- `PUT /api/v1/operations/{id}`
- `DELETE /api/v1/operations/{id}`

**Estrutura de Dados (DTO / Entity):**
- `id` (Long/UUID)
- `fieldId` (Long - FK)
- `cycleId` (Long - FK)
- `tipo` (String: 'Plantio', 'Colheita', 'Pulverização', etc.)
- `date` (LocalDate)
- `hora` (LocalTime)
- `produto` / `dosagem` (String)
- `area` (BigDecimal)
- `equipamento` / `operador` (String)
- `status` (String/Enum: 'pending', 'completed')
- `carenciaDias` / `carenciaFim` / `reentrada` (Apoio toxicológico)
- `visitaVinculada` (Long - FK para Visit)
- `estimativa` / `umidade` / `destino` (Campos específicos de colheita)

---

## 3. Ciclos de Cultura / Safras (Cycles)
Agrupa o histórico de vida de uma plantação no talhão desde o pré-plantio até a colheita.

**Endpoints Necessários:**
- `GET /api/v1/cycles`
- `GET /api/v1/cycles/{id}`
- `GET /api/v1/fields/{fieldId}/cycles` (Deve permitir filtrar por status: active/completed)
- `POST /api/v1/fields/{fieldId}/cycles` (Inicia um ciclo)
- `PUT /api/v1/cycles/{id}` (Atualiza/Encerra um ciclo)
- `DELETE /api/v1/cycles/{id}`

**Estrutura de Dados (DTO / Entity):**
- `id` (Long)
- `fieldId` (Long - FK)
- `name` (String, Ex: 'Safra 2025/26 — Soja')
- `culture` (String)
- `startDate` (LocalDate)
- `endDate` (LocalDate, nulo se ativo)
- `status` (String/Enum: 'active', 'completed')
- `yield` (String/BigDecimal, Ex: '110 sc/ha' - Inserido no fechamento)

---

## 4. Análise de Solo (Soil Analysis)
Dados químicos e físicos do solo.

**Endpoints Necessários:**
- `GET /api/v1/fields/{fieldId}/soil_analyses`
- `POST /api/v1/fields/{fieldId}/soil_analyses` (Salva a análise confirmada na base)
- `PUT /api/v1/soil_analyses/{id}`
- `DELETE /api/v1/soil_analyses/{id}`
- **ENDPOINT DE SERVIÇO:** `POST /api/v1/fields/{fieldId}/soil_analyses/upload` (Endpoint `multipart/form-data` responsável por receber o arquivo de laboratório em PDF, rodar um processo de OCR/IA e devolver o JSON preenchido para validação na UI, sem salvar direto no banco).

**Estrutura de Dados (Extensa):**
- Propriedades de acidez e bases: `phWater, phCaCl2, al, hAl, ca, mg, k, p, s, na, mo`
- Resultados de cálculos (Podem ser gerados pelo backend): `sb, ctc, ctcEfetiva, v (%), m (%), pst`
- Micronutrientes: `b, cu, fe, mn, zn`
- Físicos: `areia, silte, argila, classeTextural`
- Metadados: `sampleId, lab, culture, depth, reportDate, pdfFileName` (referência ao bucket/S3)

---

## 5. Biblioteca Agrícola / Diagnósticos (Catalog)
Dicionário do sistema contendo os tipos de pragas, doenças e deficiências pré-cadastradas.

**Endpoints Necessários:**
- `GET /api/v1/diagnostics` (Deve suportar filtro `?tipo=praga|doenca|deficiencia`)
- `GET /api/v1/diagnostics/{id}`
- `POST /api/v1/diagnostics`
- `PUT /api/v1/diagnostics/{id}`
- `DELETE /api/v1/diagnostics/{id}`

**Estrutura de Dados:**
- `id` (Long)
- `nome` (String, Ex: 'Lagarta-do-Cartucho')
- `tipo` (String/Enum: 'praga', 'doenca', 'deficiencia')

---

## 6. Relatórios (Reports) e Envios (Report Sends)
Armazena links/blobs dos PDFs técnicos gerados e o histórico de disparos automáticos (WhatsApp/E-mail).

**Endpoints Necessários (Relatórios):**
- `GET /api/v1/reports`
- `GET /api/v1/reports/{id}`
- `POST /api/v1/reports`
- `PUT /api/v1/reports/{id}`
- `DELETE /api/v1/reports/{id}`

**Endpoints Necessários (Histórico de Envios):**
- `GET /api/v1/report_sends`
- `GET /api/v1/reports/{reportId}/report_sends`
- `POST /api/v1/reports/{reportId}/report_sends`

**Estrutura de Dados:**
- **Report:** `type` (visit/operation/etc), `fieldId, propertyId, producerId, cycleId`, `periodStart, periodEnd`, `fileName`, `fileData` (URL S3), `generatedBy`.
- **Report Send:** `reportId`, `recipient` (email/telefone), `channel` ('whatsapp', 'email'), `status` ('enviado', 'falha'), `message`, `subject`, `sentAt`, `sentBy`.

---

## 7. Outras Rotas de Autenticação / Configuração
- `POST /api/v1/auth/forgot-password`: Processo de recuperação de senha via email.
- **Weather Service:** O frontend simula uma integração climática interna baseada na data de operações. É recomendável mover a lógica de integração de API Clima (OpenWeather/HG Weather) para o Backend para esconder as chaves de API e gerar os alertas meteorológicos.
