# Background Streaming + Notificação — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Manter o stream SSE ativo via Service Worker ao navegar entre páginas, salvando a resposta no IndexedDB e exibindo um badge no FAB quando a resposta chegar com o widget fechado.

**Architecture:**
Service Worker (`/ai-sw.js`) intercepta o stream SSE, acumula tokens no IndexedDB e faz broadcast via `BroadcastChannel('safralogic_ai')`. O widget escuta o canal em qualquer página: tokens em tempo real quando aberto, badge + patch da última mensagem vazia quando fechado ou ao voltar de outra página.

**Tech Stack:** Vanilla JS, Service Worker API, IndexedDB, BroadcastChannel API, SSE (fetch streaming)

---

### Task 1: Criar `/ai-sw.js` — Service Worker

**Files:**
- Create: `ai-sw.js` (raiz do projeto — `/home/carlos-garcia/safralogic-frontend-main/ai-sw.js`)

**Step 1: Criar o arquivo completo**

```javascript
'use strict';

/**
 * SafraLogic — AI Service Worker
 * Mantém o stream SSE ativo independente de navegação de página.
 * Salva tokens no IndexedDB e faz broadcast via BroadcastChannel.
 */

const DB_NAME     = 'safralogic_ai_db';
const DB_VERSION  = 1;
const STORE_NAME  = 'jobs';
const CHANNEL     = 'safralogic_ai';

// ── IndexedDB helpers ──────────────────────────────────────────────────────

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      e.target.result.createObjectStore(STORE_NAME, { keyPath: 'jobId' });
    };
    req.onsuccess  = e => resolve(e.target.result);
    req.onerror    = e => reject(e.target.error);
  });
}

async function putJob(job) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(job);
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  });
}

// ── Lifecycle ──────────────────────────────────────────────────────────────

self.addEventListener('install',  () => self.skipWaiting());
self.addEventListener('activate', e  => e.waitUntil(self.clients.claim()));

// ── Message handler ────────────────────────────────────────────────────────

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'start_stream') {
    handleStreamJob(e.data);
  }
});

// ── Stream handler ─────────────────────────────────────────────────────────

async function handleStreamJob({ jobId, url, headers, payload }) {
  const bc = new BroadcastChannel(CHANNEL);
  const startedAt = Date.now();

  await putJob({ jobId, status: 'streaming', accumulated: '', toolEvents: [], startedAt, completedAt: null });

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const reader  = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer      = '';
    let accumulated = '';
    const toolEvents = [];
    let saveCounter  = 0;

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop(); // fragmento incompleto para o próximo chunk

      for (const line of lines) {
        if (!line.trim().startsWith('data:')) continue;

        const rawContent = line.substring(5); // remove 'data:'
        if (rawContent.trim() === '[DONE]') continue;

        try {
          const event = JSON.parse(rawContent);

          if (event.event === 'tool_start') {
            toolEvents.push({ tool: event.tool, status: 'running', startedAt: Date.now() });
            bc.postMessage({ event: 'tool_event', jobId, tool: event.tool, status: 'running' });

          } else if (event.event === 'tool_done') {
            const te = toolEvents.find(t => t.tool === event.tool);
            if (te) { te.status = 'success'; te.elapsedMs = Date.now() - te.startedAt; }
            bc.postMessage({ event: 'tool_event', jobId, tool: event.tool, status: 'success' });

          } else if (event.event === 'tool_error') {
            const te = toolEvents.find(t => t.tool === event.tool);
            if (te) te.status = 'error';
            bc.postMessage({ event: 'tool_event', jobId, tool: event.tool, status: 'error' });

          } else {
            const token = event.delta || event.content || event.text || '';
            if (token) {
              accumulated += token;
              bc.postMessage({ event: 'token', jobId, token });
              if (++saveCounter % 20 === 0) {
                putJob({ jobId, status: 'streaming', accumulated, toolEvents, startedAt, completedAt: null });
              }
            }
          }

        } catch (_) {
          // Token em texto puro (não JSON)
          if (rawContent && rawContent.trim()) {
            accumulated += rawContent;
            bc.postMessage({ event: 'token', jobId, token: rawContent });
            if (++saveCounter % 20 === 0) {
              putJob({ jobId, status: 'streaming', accumulated, toolEvents, startedAt, completedAt: null });
            }
          }
        }
      }
    }

    await putJob({ jobId, status: 'complete', accumulated, toolEvents, startedAt, completedAt: Date.now() });
    bc.postMessage({ event: 'job_complete', jobId });

  } catch (err) {
    await putJob({ jobId, status: 'error', accumulated: '', toolEvents: [], startedAt, completedAt: Date.now() });
    bc.postMessage({ event: 'job_error', jobId, error: err.message });
  } finally {
    bc.close();
  }
}
```

**Step 2: Verificar manualmente**

Abrir o DevTools → Application → Service Workers. Após carregar uma página com o widget, o SW deve aparecer registrado.

---

### Task 2: Modificar `ai-assistant-service.js` — adicionar branch SW

**Files:**
- Modify: `js/services/modules/ai-assistant-service.js`

O service precisa de 3 adições:
1. `initSW()` — registra o SW e resolve `true`/`false`
2. `sendMessageViaSW()` — envia via SW + escuta BroadcastChannel
3. Modificar `sendMessage()` — chama `initSW()` e faz branch

**Step 1: Adicionar `initSW` e helper `getSwController` após o início do IIFE**

Após a linha `'use strict';` dentro do IIFE, adicionar:

```javascript
    // ── Service Worker Support ─────────────────────────────────────────────

    var _swReady = false;
    var _swInitPromise = null;

    function initSW() {
        if (_swInitPromise) return _swInitPromise;
        if (!('serviceWorker' in navigator) || !('BroadcastChannel' in window)) {
            _swInitPromise = Promise.resolve(false);
            return _swInitPromise;
        }
        _swInitPromise = navigator.serviceWorker.register('/ai-sw.js')
            .then(function() { return navigator.serviceWorker.ready; })
            .then(function() { _swReady = true; return true; })
            .catch(function() { return false; });
        return _swInitPromise;
    }

    function getSwController() {
        return new Promise(function(resolve) {
            if (navigator.serviceWorker.controller) {
                resolve(navigator.serviceWorker.controller);
                return;
            }
            navigator.serviceWorker.addEventListener('controllerchange', function() {
                resolve(navigator.serviceWorker.controller);
            }, { once: true });
        });
    }
```

**Step 2: Adicionar `sendMessageViaSW` antes da função `sendMessage` existente**

```javascript
    function sendMessageViaSW(message, fileData, callbacks) {
        var jobId = typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : (Date.now().toString(36) + Math.random().toString(36).slice(2));

        var token = typeof TokenService !== 'undefined' ? TokenService.getToken() : null;
        var headers = {
            'Content-Type':  'application/json',
            'Accept':        'text/event-stream'
        };
        if (token) headers['Authorization'] = 'Bearer ' + token;

        var payload = {
            message:     message,
            fileBase64:  fileData ? fileData.base64   : null,
            mimeType:    fileData ? fileData.mimeType  : null
        };

        // Canal BroadcastChannel exclusivo para este stream
        var bc = new BroadcastChannel('safralogic_ai');
        bc.onmessage = function(e) {
            var data   = e.data;
            if (data.jobId !== jobId) return;

            if (data.event === 'token') {
                if (callbacks.onToken) callbacks.onToken(data.token);

            } else if (data.event === 'tool_event') {
                if (callbacks.onToolEvent) callbacks.onToolEvent(data.tool, data.status, null);

            } else if (data.event === 'job_complete') {
                bc.close();
                if (callbacks.onComplete) callbacks.onComplete();

            } else if (data.event === 'job_error') {
                bc.close();
                if (callbacks.onError) callbacks.onError(new Error(data.error || 'Erro no stream'));
            }
        };

        // Expõe o jobId para o widget marcar como lido depois
        AiAssistantService._currentJobId = jobId;

        getSwController().then(function(controller) {
            var url = ApiClient.getBaseUrl() + '/ai/stream';
            controller.postMessage({ type: 'start_stream', jobId: jobId, url: url, headers: headers, payload: payload });
        });
    }
```

**Step 3: Modificar `sendMessage` para fazer branch**

Trocar a implementação atual de `sendMessage`:

```javascript
    async function sendMessage(message, fileData, callbacks) {
        var swOk = await initSW();
        if (swOk) {
            sendMessageViaSW(message, fileData, callbacks);
        } else {
            sendMessageDirect(message, fileData, callbacks);
        }
    }
```

E renomear a implementação original para `sendMessageDirect` (substituir `function sendMessage(` por `function sendMessageDirect(`).

**Step 4: Exportar `initSW` no objeto retornado**

```javascript
    return {
        initSW:      initSW,
        sendMessage: sendMessage
    };
```

---

### Task 3: Modificar `ai-chat-widget.js` — badge, IDB helpers, BC de notificação, init

**Files:**
- Modify: `js/components/ai-chat-widget.js`

**Step 1: Adicionar variáveis de módulo logo após `let isSending = false;`**

```javascript
  // ── Background stream state ──
  let notificationBc = null;
```

**Step 2: Adicionar funções `showBadge`, `clearBadge` e helpers IDB logo após `formatDuration`**

```javascript
  // ── Badge de notificação ──
  function showBadge() {
    const badge = document.getElementById('aiWidgetBadge');
    if (badge) badge.style.display = 'flex';
  }

  function clearBadge() {
    const badge = document.getElementById('aiWidgetBadge');
    if (badge) badge.style.display = 'none';
  }

  // ── IndexedDB helpers (leitura) ────────────────────────────────────────
  function openIdb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('safralogic_ai_db', 1);
      req.onupgradeneeded = e => e.target.result.createObjectStore('jobs', { keyPath: 'jobId' });
      req.onsuccess  = e => resolve(e.target.result);
      req.onerror    = e => reject(e.target.error);
    });
  }

  async function readLatestJobFromIdb() {
    try {
      const db = await openIdb();
      return new Promise((resolve, reject) => {
        const tx  = db.transaction('jobs', 'readonly');
        const req = tx.objectStore('jobs').getAll();
        req.onsuccess = e => {
          const jobs = e.target.result;
          if (!jobs.length) { resolve(null); return; }
          jobs.sort((a, b) => b.startedAt - a.startedAt);
          resolve(jobs[0]);
        };
        req.onerror = e => reject(e.target.error);
      });
    } catch (_) { return null; }
  }

  async function markJobRead(jobId) {
    try {
      const db = await openIdb();
      return new Promise(resolve => {
        const tx    = db.transaction('jobs', 'readwrite');
        const store = tx.objectStore('jobs');
        const req   = store.get(jobId);
        req.onsuccess = e => {
          const job = e.target.result;
          if (job) { job.status = 'read'; store.put(job); }
        };
        tx.oncomplete = () => resolve();
        tx.onerror    = () => resolve();
      });
    } catch (_) {}
  }
```

**Step 3: Adicionar `patchLastEmptyAiBubble` após as funções IDB**

```javascript
  function patchLastEmptyAiBubble(job) {
    // Encontra a última mensagem AI sem conteúdo (stream interrompido por navegação)
    const lastEmptyAi = [...messages].reverse().find(m => m.role === 'ai' && !m.content);
    if (!lastEmptyAi) return;

    // Atualiza o objeto de mensagem
    lastEmptyAi.content = job.accumulated || '';
    lastEmptyAi.tools   = (job.toolEvents || [])
      .filter(te => te.status !== 'running')
      .map(te => ({
        name:       te.tool,
        status:     te.status === 'success' ? 'success' : 'error',
        statusText: te.status === 'success' ? 'Concluído' : 'Erro',
        elapsed:    te.elapsedMs ? formatDuration(te.elapsedMs) : ''
      }));

    saveHistory();

    // Atualiza o DOM da última bolha AI
    const allAiEls   = messagesContainer.querySelectorAll('.ai-widget-msg.ai');
    const lastAiEl   = allAiEls[allAiEls.length - 1];
    if (!lastAiEl) return;

    const bubbleEl = lastAiEl.querySelector('.ai-widget-msg-bubble');
    if (!bubbleEl) return;

    // Remove typing dots se ainda existir
    const typing = bubbleEl.querySelector('.ai-widget-typing');
    if (typing) typing.remove();

    // Renderiza tool cards
    if (lastEmptyAi.tools.length > 0) {
      let pipeline = bubbleEl.querySelector('.ai-widget-tool-pipeline');
      if (!pipeline) {
        pipeline = document.createElement('div');
        pipeline.className = 'ai-widget-tool-pipeline';
        bubbleEl.insertBefore(pipeline, bubbleEl.firstChild);
      }
      pipeline.innerHTML = '';
      lastEmptyAi.tools.forEach(t => {
        const info = getToolInfo(t.name);
        const card = createToolCard(t.name, info);
        setToolCardStatus(card, t.status, t.statusText, t.elapsed);
        pipeline.appendChild(card);
      });
    }

    // Renderiza conteúdo markdown
    if (lastEmptyAi.content) {
      let contentDiv = bubbleEl.querySelector('.ai-widget-md-content');
      if (!contentDiv) {
        contentDiv = document.createElement('div');
        contentDiv.className = 'ai-widget-md-content';
        bubbleEl.appendChild(contentDiv);
      }
      contentDiv.innerHTML = renderMd(lastEmptyAi.content);
    }

    scrollToBottom();
  }
```

**Step 4: Adicionar `checkAndResumeBackgroundJob` após `patchLastEmptyAiBubble`**

```javascript
  async function checkAndResumeBackgroundJob() {
    const job = await readLatestJobFromIdb();
    if (!job || job.status === 'read' || job.status === 'error') return;

    if (job.status === 'complete') {
      patchLastEmptyAiBubble(job);
      if (!isOpen) showBadge();
      await markJobRead(job.jobId);
    }
    // Se 'streaming': o BC de notificação vai receber job_complete quando terminar
  }
```

**Step 5: Adicionar setup do BroadcastChannel de notificação no `init()`**

Trocar a função `init` existente:

```javascript
  async function init() {
    try {
      await ensureMarked();
    } catch (e) {
      console.warn('Aviso: O widget de chat IA operará sem renderização de Markdown:', e.message);
    }

    // Pré-registra o Service Worker para ter o controller pronto antes do primeiro send
    if (servicePromise) {
      servicePromise.then(() => {
        if (typeof AiAssistantService !== 'undefined') AiAssistantService.initSW();
      });
    } else if (typeof AiAssistantService !== 'undefined') {
      AiAssistantService.initSW();
    }

    // Canal persistente de notificação (independente de stream ativo)
    if ('BroadcastChannel' in window) {
      notificationBc = new BroadcastChannel('safralogic_ai');
      notificationBc.onmessage = async (e) => {
        if (e.data.event !== 'job_complete') return;
        const job = await readLatestJobFromIdb();
        if (!job || job.status === 'read') return;
        patchLastEmptyAiBubble(job);
        if (!isOpen) showBadge();
        await markJobRead(job.jobId);
      };
    }

    if (messages.length > 0) {
      messages.forEach(renderMessage);
    }

    // Verifica se há job completo que não foi visto (navegação durante stream)
    await checkAndResumeBackgroundJob();
  }
```

**Step 6: Limpar badge ao abrir widget — modificar `toggleWidget`**

```javascript
  function toggleWidget() {
    isOpen = !isOpen;
    localStorage.setItem('safralogic_ai_open', isOpen);
    modal.classList.toggle('visible', isOpen);
    backdrop.classList.toggle('visible', isOpen);
    fab.classList.toggle('active', isOpen);
    if (isOpen) {
      clearBadge();           // ← NOVO
      textarea.focus();
      scrollToBottom();
    }
  }
```

---

### Task 4: Verificação manual end-to-end

**Cenário 1 — Mesma página, widget fechado:**
1. Abrir o app, fechar o widget (clica no X)
2. Enviar pergunta pelo widget enquanto fechado (via sugestões ou reabrindo brevemente)
3. Aguardar resposta → badge vermelho aparece no FAB
4. Clicar no FAB → badge some, resposta já renderizada

**Cenário 2 — Navegação durante stream:**
1. Abrir widget, enviar pergunta técnica longa (ex: "calcule calagem para soja pH 5.0 Al 0.8 em MT")
2. Assim que aparecer o tool card (Base Embrapa buscando), navegar para `/dashboard.html`
3. Aguardar 5-10s
4. Navegar de volta para qualquer página com widget
5. Badge aparece no FAB
6. Abrir widget → resposta completa renderizada, badge some

**Cenário 3 — DevTools verificação:**
- Application → Service Workers → deve mostrar `ai-sw.js` como `activated and running`
- Application → IndexedDB → `safralogic_ai_db` → `jobs` → deve mostrar o job com `status: 'read'` após abertura
