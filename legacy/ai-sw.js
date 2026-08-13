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

let _db = null;
function openDb() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      e.target.result.createObjectStore(STORE_NAME, { keyPath: 'jobId' });
    };
    req.onsuccess  = e => { _db = e.target.result; resolve(_db); };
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
    e.waitUntil(handleStreamJob(e.data));
  }
});

// ── Stream handler ─────────────────────────────────────────────────────────

async function handleStreamJob({ jobId, url, headers, payload }) {
  const bc = new BroadcastChannel(CHANNEL);
  const startedAt = Date.now();

  await putJob({ jobId, status: 'streaming', accumulated: '', toolEvents: [], startedAt, completedAt: null });

  let buffer      = '';
  let accumulated = '';
  const toolEvents = [];
  let saveCounter  = 0;
  let reader = null;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.trim().startsWith('data:')) continue;

        const rawContent = line.substring(5).trimStart();
        if (rawContent === '[DONE]') continue;

        try {
          const event = JSON.parse(rawContent);

          if (event.event === 'tool_start') {
            toolEvents.push({ tool: event.tool, status: 'running', startedAt: Date.now() });
            bc.postMessage({ event: 'tool_event', jobId, tool: event.tool, status: 'running' });

          } else if (event.event === 'tool_done') {
            const te = toolEvents.find(t => t.tool === event.tool);
            if (te) {
              te.status = 'success';
              te.elapsedMs = Date.now() - te.startedAt;
              bc.postMessage({ event: 'tool_event', jobId, tool: event.tool, status: 'success' });
            }

          } else if (event.event === 'tool_error') {
            const te = toolEvents.find(t => t.tool === event.tool);
            if (te) {
              te.status = 'error';
              bc.postMessage({ event: 'tool_event', jobId, tool: event.tool, status: 'error' });
            }

          } else {
            const token = event.delta || event.content || event.text || '';
            if (token) {
              accumulated += token;
              bc.postMessage({ event: 'token', jobId, token });
              if (++saveCounter % 20 === 0) {
                putJob({ jobId, status: 'streaming', accumulated, toolEvents, startedAt, completedAt: null }).catch(() => {});
              }
            }
          }

        } catch (_) {
          const trimmed = rawContent.trimStart();
          if (trimmed && trimmed[0] !== '{' && trimmed[0] !== '[') {
            accumulated += rawContent;
            bc.postMessage({ event: 'token', jobId, token: rawContent });
            if (++saveCounter % 20 === 0) {
              putJob({ jobId, status: 'streaming', accumulated, toolEvents, startedAt, completedAt: null }).catch(() => {});
            }
          }
        }
      }
    }

    const remaining = decoder.decode();
    if (remaining) accumulated += remaining;

    await putJob({ jobId, status: 'complete', accumulated, toolEvents, startedAt, completedAt: Date.now() });
    bc.postMessage({ event: 'job_complete', jobId });

  } catch (err) {
    if (reader) reader.cancel().catch(() => {});
    await putJob({ jobId, status: 'error', accumulated, toolEvents, startedAt, completedAt: Date.now() });
    bc.postMessage({ event: 'job_error', jobId, error: err.message });
  } finally {
    bc.close();
  }
}
