/**
 * SafraLogic — AI Chat Widget
 * Botão flutuante + modal de chat que pode ser injetado em qualquer página.
 * Auto-inicializa ao carregar. Não depende da página ai-assistant.html.
 */
(function () {
  'use strict';

  // ── Não renderizar na página do assistente full ──
  if (document.querySelector('.ai-module-layout')) return;

  // ── Config ──


  // ── Tool Map (mesmo do assistente full) ──
  const TOOL_MAP = {
    callOcrWorker:        { name: 'Extração Visual (OCR)', icon: 'fas fa-eye', category: 'tools', loadingText: 'Extraindo dados da imagem…' },
    callAgronomicExpert: { name: 'Cérebro Agronômico', icon: 'fas fa-calculator', category: 'tools', loadingText: 'Processando cálculos…' },
    callReviewerAgent:   { name: 'Revisão Técnica',        icon: 'fas fa-clipboard-check', category: 'review', loadingText: 'Elaborando laudo técnico…' },
    calcular_necessidade_calagem: { name: 'Calagem (V%)',   icon: 'fas fa-flask',      category: 'tools', loadingText: 'Calculando calagem…' },
    calcular_calagem_al_ca_mg:    { name: 'Calagem (Al)',   icon: 'fas fa-flask',      category: 'tools', loadingText: 'Calculando calagem…' },
    recomendar_calcario:          { name: 'Recom. Calcário',icon: 'fas fa-mountain',   category: 'tools', loadingText: 'Recomendando calcário…' },
    calcular_gessagem:            { name: 'Gessagem',       icon: 'fas fa-layer-group',category: 'tools', loadingText: 'Calculando gessagem…' },
    calcular_saturacao_bases:     { name: 'Saturação Bases', icon: 'fas fa-chart-pie', category: 'tools' },
    calcular_relacao_ca_mg:       { name: 'Relação Ca:Mg',  icon: 'fas fa-balance-scale', category: 'tools' },
    recomendar_adubacao_npk:      { name: 'Adubação NPK',   icon: 'fas fa-seedling',  category: 'tools', loadingText: 'Calculando NPK…' },
    interpretar_analise_solo:     { name: 'Análise de Solo', icon: 'fas fa-microscope',category: 'tools', loadingText: 'Interpretando análise de solo…' },
    interpretar_micronutrientes:  { name: 'Micronutrientes', icon: 'fas fa-atom',      category: 'tools' },
    sequential_thinking:          { name: 'Raciocínio AI',       icon: 'fas fa-brain',        category: 'tools', loadingText: 'Planejando análise…' },
    
    // Orquestrador Multi-Agentes (pipeline semântico)
    consultarDicionarioAgrotermos:{ name: 'Normalizando Termos',   icon: 'fas fa-book',            category: 'tools', loadingText: 'Normalizando termos agronômicos…' },
    consultarEspecialistaManejo:  { name: 'Especialista Manejo',   icon: 'fas fa-user-graduate',   category: 'tools', loadingText: 'Consultando diretrizes Embrapa…' },
    consultarLegislacaoAgrofit:   { name: 'Auditoria MAPA',        icon: 'fas fa-gavel',           category: 'tools', loadingText: 'Consultando registro MAPA/Agrofit…' },

    // RespondeAgro / Embrapa
    searchAgroKnowledge:          { name: 'Base Embrapa',          icon: 'fas fa-seedling',        category: 'tools', loadingText: 'Consultando base Embrapa…' },

    // AGROFIT / MAPA
    searchProdutosFormulados:     { name: 'AGROFIT/MAPA',          icon: 'fas fa-shield-alt',      category: 'tools', loadingText: 'Consultando defensivos registrados…' },

    // Agrotermos / Embrapa
    searchTermoComRelacoes:       { name: 'Mapa de Relações',      icon: 'fas fa-project-diagram', category: 'tools', loadingText: 'Construindo mapa de relações…' },

    // Gestão e Cadastro
    createProducer:               { name: 'Cadastro de Produtor', icon: 'fas fa-user-plus',    category: 'tools', loadingText: 'Cadastrando produtor…' },
    createFarm:                   { name: 'Cadastro de Fazenda',  icon: 'fas fa-tractor',      category: 'tools', loadingText: 'Cadastrando fazenda…' },
    listProducers:                { name: 'Listar Produtores',    icon: 'fas fa-users',        category: 'tools', loadingText: 'Buscando produtores…' },
    getFarms:                     { name: 'Listar Fazendas',      icon: 'fas fa-tractor',      category: 'tools', loadingText: 'Buscando fazendas…' },
    listFields:                   { name: 'Listar Talhões',       icon: 'fas fa-map-location-dot', category: 'tools', loadingText: 'Buscando talhões…' },
    createField:                  { name: 'Cadastro de Talhão',   icon: 'fas fa-plus-circle',    category: 'tools', loadingText: 'Cadastrando talhão…' },
    
    // Operações
    listOperationsByFieldName:    { name: 'Listando Operação do Talhão', icon: 'fas fa-history',         category: 'tools', loadingText: 'Buscando operações do talhão…' },
    listScheduledOperationsByUserId: { name: 'Agenda Geral',      icon: 'fas fa-calendar-alt',   category: 'tools', loadingText: 'Consultando sua agenda…' },
    createOperationByFieldName:   { name: 'Agendando Operação',  icon: 'fas fa-calendar-plus',  category: 'tools', loadingText: 'Registrando agendamento…' },
    searchPendingOperationsByField: { name: 'Buscando Agendamentos', icon: 'fas fa-search',        category: 'tools', loadingText: 'Localizando operações…' },
    rescheduleOperation:          { name: 'Reagendando Operação', icon: 'fas fa-calendar-alt',   category: 'tools', loadingText: 'Alterando data/hora…' },
    
    // Análises de Solo
    listSoilAnalysesByField:      { name: 'Análises de Solo',     icon: 'fas fa-microscope',     category: 'tools', loadingText: 'Buscando análises…' },
    extractSoilAnalysisData:      { name: 'Extração PDF Solo',    icon: 'fas fa-file-pdf',       category: 'tools', loadingText: 'Extraindo dados do PDF…' },
    
    // Ajuda
    getUserGuide:                 { name: 'Guia do Usuário',      icon: 'fas fa-book',           category: 'tools', loadingText: 'Gerando guia de uso…' }
  };

  function getToolInfo(name) {
    return TOOL_MAP[name] || { name: name, icon: 'fas fa-cog', category: 'tools', loadingText: 'Executando…' };
  }

  function formatDuration(ms) {
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  }

  // ── Badge de notificação ──
  const BADGE_KEY = 'safralogic_ai_badge';

  function showBadge() {
    const badge = document.getElementById('aiWidgetBadge');
    if (badge) badge.style.display = 'flex';
    localStorage.setItem(BADGE_KEY, '1');
  }

  function clearBadge() {
    const badge = document.getElementById('aiWidgetBadge');
    if (badge) badge.style.display = 'none';
    localStorage.removeItem(BADGE_KEY);
  }

  function restoreBadge() {
    if (localStorage.getItem(BADGE_KEY) === '1') showBadge();
  }

  // ── IndexedDB helpers (leitura da página) ──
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

  function patchLastEmptyAiBubble(job) {
    const lastEmptyAi = [...messages].reverse().find(m => m.role === 'ai' && !m.content);
    if (!lastEmptyAi) return;

    lastEmptyAi.content = job.accumulated || (job.status === 'error' ? '_A resposta foi interrompida. Por favor, tente novamente._' : '');
    lastEmptyAi.tools   = (job.toolEvents || [])
      .filter(te => te.status !== 'running')
      .map(te => ({
        name:       te.tool,
        status:     te.status === 'success' ? 'success' : 'error',
        statusText: te.status === 'success' ? 'Concluído' : 'Erro',
        elapsed:    te.elapsedMs ? formatDuration(te.elapsedMs) : ''
      }));

    saveHistory();

    const allAiEls = messagesContainer.querySelectorAll('.ai-widget-msg.ai');
    const lastAiEl = allAiEls[allAiEls.length - 1];
    if (!lastAiEl) return;

    const bubbleEl = lastAiEl.querySelector('.ai-widget-msg-bubble');
    if (!bubbleEl) return;

    const typing = bubbleEl.querySelector('.ai-widget-typing');
    if (typing) typing.remove();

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

  async function checkAndResumeBackgroundJob() {
    const job = await readLatestJobFromIdb();
    if (!job || job.status === 'read') return;

    if (job.status === 'complete') {
      patchLastEmptyAiBubble(job);
      if (!isOpen) showBadge();
      await markJobRead(job.jobId);
    } else if (job.status === 'error') {
      patchLastEmptyAiBubble(job);
      await markJobRead(job.jobId);
    } else if (job.status === 'streaming') {
      // Job travado há mais de 10 min = SW crashou ou backend caiu
      const STALE_MS = 10 * 60 * 1000;
      if (Date.now() - job.startedAt > STALE_MS) {
        patchLastEmptyAiBubble(job);
        await markJobRead(job.jobId);
      }
      // senão: notificationBc receberá job_complete quando SW terminar
    }
  }

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  // ── Inline Markdown Parser (primary renderer — sem dependência de CDN) ──
  function htmlEsc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function inlineMd(text) {
    let t = htmlEsc(text);
    // Bold **text** ou __text__
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/__(.+?)__/g, '<strong>$1</strong>');
    // Italic *text* ou _text_ (não dentro de palavras)
    t = t.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    t = t.replace(/(?<![a-zA-Z0-9])_([^_\n]+)_(?![a-zA-Z0-9])/g, '<em>$1</em>');
    // Inline code
    t = t.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    // Strikethrough
    t = t.replace(/~~(.+?)~~/g, '<s>$1</s>');
    return t;
  }

  function buildTable(lines) {
    if (lines.length < 2) {
      return '<p>' + lines.map(htmlEsc).join('<br>') + '</p>';
    }
    const parseRow = (line) =>
      line.replace(/^\||\|$/g, '').split('|').map(c => c.trim());

    const isSeparator = (line) => /^[\s|:\-]+$/.test(line);
    let headerIdx = 0;
    let separatorIdx = 1;
    // Detecta se a linha 1 é separador
    if (!isSeparator(lines[1])) return '<p>' + lines.map(htmlEsc).join('<br>') + '</p>';

    const headers = parseRow(lines[headerIdx]);
    const rows = lines.slice(separatorIdx + 1)
      .filter(l => l.includes('|'))
      .map(parseRow);

    let t = '<div class="ai-widget-table-wrap"><table><thead><tr>';
    headers.forEach(h => { t += `<th>${inlineMd(h)}</th>`; });
    t += '</tr></thead><tbody>';
    rows.forEach(row => {
      if (!row.length || (row.length === 1 && !row[0])) return;
      t += '<tr>';
      const maxCols = Math.max(headers.length, row.length);
      for (let c = 0; c < maxCols; c++) {
        t += `<td>${inlineMd(row[c] || '')}</td>`;
      }
      t += '</tr>';
    });
    t += '</tbody></table></div>';
    return t;
  }

  function parseMarkdown(text) {
    if (!text) return '';
    const lines = text.split('\n');
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      // Fenced code block
      if (/^```/.test(trimmed)) {
        const lang = trimmed.slice(3).trim();
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // fecha ```
        const langAttr = lang ? ` class="language-${htmlEsc(lang)}"` : '';
        out.push(`<pre><code${langAttr}>${codeLines.map(htmlEsc).join('\n')}</code></pre>`);
        continue;
      }

      // Heading  # ## ###
      const hm = line.match(/^(#{1,6})\s+(.+)/);
      if (hm) {
        const lvl = hm[1].length;
        out.push(`<h${lvl}>${inlineMd(hm[2])}</h${lvl}>`);
        i++; continue;
      }

      // Horizontal rule
      if (/^[-*_]{3,}\s*$/.test(trimmed)) {
        out.push('<hr>');
        i++; continue;
      }

      // Blockquote
      if (/^>\s?/.test(line)) {
        const bqLines = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          bqLines.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        out.push(`<blockquote>${bqLines.map(inlineMd).join('<br>')}</blockquote>`);
        continue;
      }

      // Table: linha atual tem | E próxima linha é separador
      if (line.includes('|')) {
        const nextLine = lines[i + 1] || '';
        const isSep = /^[\s|:\-]+$/.test(nextLine) && nextLine.includes('-');
        if (isSep) {
          const tblLines = [];
          while (i < lines.length && lines[i].includes('|')) {
            tblLines.push(lines[i]);
            i++;
          }
          out.push(buildTable(tblLines));
          continue;
        }
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push(`<li>${inlineMd(lines[i].replace(/^\s*[-*+]\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(`<li>${inlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      // Empty line
      if (!trimmed) { i++; continue; }

      // Paragraph: coleta linhas consecutivas não-especiais
      const paraLines = [];
      while (i < lines.length) {
        const l = lines[i];
        const lt = l.trim();
        if (!lt) break;
        if (/^#{1,6}\s/.test(l)) break;
        if (/^```/.test(lt)) break;
        if (/^\s*[-*+]\s/.test(l)) break;
        if (/^\s*\d+\.\s/.test(l)) break;
        if (/^[-*_]{3,}\s*$/.test(lt)) break;
        if (/^>\s?/.test(l)) break;
        // Para tabela: só quebra se a PRÓXIMA linha for separador
        if (l.includes('|')) {
          const nl = lines[i + 1] || '';
          if (/^[\s|:\-]+$/.test(nl) && nl.includes('-')) break;
        }
        paraLines.push(l);
        i++;
      }
      if (paraLines.length) {
        out.push(`<p>${paraLines.map(inlineMd).join('<br>')}</p>`);
      }
    }

    return out.join('\n');
  }

  function renderMd(text) {
    if (window.marked) {
      try {
        const renderer = new marked.Renderer();
        renderer.link = function(token) {
          const href = token.href || '';
          // token.text pode ser undefined em marked v12 quando é autolink de email
          const label = token.text || token.raw || href;
          // Não renderiza emails como link clicável — exibe só o texto
          if (href.startsWith('mailto:')) return label;
          return `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
        };
        return marked.parse(text, { renderer });
      } catch (_) { /* fallback */ }
    }
    return parseMarkdown(text);
  }

  // ── Identidade ──
  function getUserName() {
    if (typeof TokenService !== 'undefined') {
      const info = TokenService.getUserInfo();
      if (info) return info.username || info.name || 'Usuário';
    }
    return 'Usuário';
  }
  const AI_NAME = 'Inteligência Agronômica';

  // ── Inject HTML ──
  function injectWidget() {
    // Backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'ai-widget-backdrop';
    backdrop.id = 'aiWidgetBackdrop';
    document.body.appendChild(backdrop);

    // Modal
    const modal = document.createElement('div');
    modal.className = 'ai-widget-modal';
    modal.id = 'aiWidgetModal';
    modal.innerHTML = `
      <div class="ai-widget-header">
        <div class="ai-widget-header-logo"><i class="fas fa-leaf"></i></div>
        <div class="ai-widget-header-info">
          <h6 class="ai-widget-header-title">SafraLogic · Inteligência Agronômica</h6>
          <p class="ai-widget-header-subtitle">Assistente de Cálculos Agronômicos</p>
        </div>
        <button class="ai-widget-close-btn" id="aiWidgetCloseBtn" title="Fechar"><i class="fas fa-xmark"></i></button>
      </div>
      <div class="ai-widget-messages" id="aiWidgetMessages">
        <div class="ai-widget-empty" id="aiWidgetEmpty">
          <div class="ai-widget-empty-icon"><i class="fas fa-leaf"></i></div>
          <h6>Inteligência Agronômica</h6>
          <p>Calcule calagem, gessagem, adubação NPK e interprete análises de solo com precisão técnica.</p>
          <div class="ai-widget-suggestions" id="aiWidgetSuggestions">
            <button class="ai-widget-suggestion" data-query="Calcule a calagem pelo método V% para soja em MT"><i class="fas fa-flask"></i>Calagem V% Soja</button>
            <button class="ai-widget-suggestion" data-query="Recomende adubação NPK para milho com P=8 K=60"><i class="fas fa-seedling"></i>Adubação NPK</button>
            <button class="ai-widget-suggestion" data-query="Interprete esta análise: pH 5.2, Ca 2.1, Mg 0.8, K 45, Al 0.3, H+Al 4.5, P 6.5, MO 28"><i class="fas fa-microscope"></i>Interpretar Solo</button>
            <button class="ai-widget-suggestion" data-query="Quais são suas ferramentas disponíveis?"><i class="fas fa-cog"></i>Ferramentas</button>
          </div>
        </div>
      </div>
      <div class="ai-widget-input-area">
        <div id="aiWidgetFileChip" style="display:none; align-items:center; gap:8px; padding:6px 10px; background:#eff6ff; border-radius:10px; font-size:12px; margin-bottom:10px; border:1px solid #bfdbfe; color: #1e3a8a; font-weight: 500;">
          <i class="fas fa-paperclip"></i> <span id="aiWidgetFileName" style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"></span>
          <button id="aiWidgetFileRemove" style="background:none;border:none;color:#3b82f6;cursor:pointer;padding:0 2px;"><i class="fas fa-xmark"></i></button>
        </div>
        <div style="display: flex; gap: 10px; align-items: flex-end;">
          <input type="file" id="aiWidgetFileInput" accept=".pdf,.png,.jpg,.jpeg,.txt,.csv" style="display:none;">
          <button class="ai-widget-attach-btn" id="aiWidgetAttachBtn" title="Anexar PDF/Imagem" style="width: 38px; height: 38px; border-radius: 12px; border: 1.5px solid #e2e8f0; background: #ffffff; color: #64748b; font-size: 1rem; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s ease;"><i class="fas fa-paperclip"></i></button>
          <div class="ai-widget-input-wrapper" style="flex: 1;">
            <textarea class="ai-widget-textarea" id="aiWidgetInput" placeholder="Sua pergunta…" rows="1" style="width: 100%;"></textarea>
            <button class="ai-widget-send-btn" id="aiWidgetSendBtn" disabled title="Enviar"><i class="fas fa-arrow-up"></i></button>
          </div>
        </div>
      </div>
      <div class="ai-widget-disclaimer">Inteligência Agronômica · SafraLogic</div>
    `;
    document.body.appendChild(modal);

    // FAB
    const fab = document.createElement('button');
    fab.className = 'ai-widget-fab';
    fab.id = 'aiWidgetFab';
    fab.title = 'Inteligência Agronômica';
    fab.innerHTML = `<i class="fas fa-comment-dots"></i><i class="fas fa-xmark"></i><span class="ai-widget-fab-badge" id="aiWidgetBadge"></span>`;
    document.body.appendChild(fab);

    return { fab, modal, backdrop };
  }

  // ── Init ──
  const { fab, modal, backdrop } = injectWidget();
  const messagesContainer = document.getElementById('aiWidgetMessages');
  const emptyState = document.getElementById('aiWidgetEmpty');
  const textarea = document.getElementById('aiWidgetInput');
  const sendBtn = document.getElementById('aiWidgetSendBtn');
  const closeBtn = document.getElementById('aiWidgetCloseBtn');
  const attachBtn = document.getElementById('aiWidgetAttachBtn');
  const fileInput = document.getElementById('aiWidgetFileInput');
  const fileChip = document.getElementById('aiWidgetFileChip');
  const fileName = document.getElementById('aiWidgetFileName');
  const fileRemove = document.getElementById('aiWidgetFileRemove');

  let isOpen = localStorage.getItem('safralogic_ai_open') === 'true';
  let isSending = false;
  let notificationBc = null;
  let attachedPdf = null;

  const HISTORY_KEY = 'safralogic_ai_history';
  const MAX_HISTORY_MESSAGES = 60;

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  let messages = loadHistory();

  attachBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    fileInput.value = '';
    if (file.size > 10 * 1024 * 1024) return alert('O limite é 10 MB.');

    attachBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    try {
      const ext = file.name.split('.').pop().toLowerCase();
      const isImage = ['jpg','jpeg','png','webp'].includes(ext);
      let fileText;
      let extractedImages = [];

      if (isImage || ext === 'pdf') {
        const dataUrl = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = () => rej(new Error('Erro'));
          r.readAsDataURL(file);
        });

        if (isImage) {
            fileText = `[Imagem: ${file.name} enviada para análise OCR]`;
            extractedImages = [dataUrl];
        } else {
            fileText = `[PDF: ${file.name} enviado diretamente via Vision/Document API]`;
            extractedImages = [dataUrl];
        }
      } else {
        const result = await extractFileText(file);
        fileText = result.text;
        extractedImages = result.images;
      }

      attachedPdf = {
          name: file.name,
          text: fileText,
          base64: extractedImages[0]?.split(',')[1],
          mimeType: extractedImages[0]?.split(';')[0].split(':')[1],
          isImage
      };
      fileName.textContent = file.name;
      fileChip.style.display = 'flex';
      sendBtn.disabled = false;
    } catch(e) {
      alert(e.message);
    } finally {
      attachBtn.innerHTML = '<i class="fas fa-paperclip"></i>';
    }
  });

  fileRemove.addEventListener('click', () => {
    attachedPdf = null;
    fileChip.style.display = 'none';
    sendBtn.disabled = !textarea.value.trim();
  });

  // ── Load marked.js ──
  function ensureMarked() {
    return new Promise((resolve, reject) => {
      const applyOptions = () => {
        if (typeof marked !== 'undefined') {
          // Configura marked globalmente (gfm e breaks são essenciais para o assistente agronômico)
          try {
            marked.use({ gfm: true, breaks: true, pedantic: false });
          } catch (_) { /* opções inválidas ignoradas */ }
          resolve();
        } else {
          reject(new Error('Marked.js script carregado mas objeto global não encontrado.'));
        }
      };

      if (window.marked) {
        applyOptions();
        return;
      }

      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/marked@12.0.0/marked.min.js';
      s.onload = applyOptions;
      s.onerror = () => reject(new Error('Erro crítico ao carregar marked.js pelo CDN. Fallback para texto puro.'));
      document.head.appendChild(s);
    });
  }

  // ── Toggle Widget ──
  function toggleWidget() {
    isOpen = !isOpen;
    localStorage.setItem('safralogic_ai_open', isOpen);
    modal.classList.toggle('visible', isOpen);
    backdrop.classList.toggle('visible', isOpen);
    fab.classList.toggle('active', isOpen);
    if (isOpen) {
      clearBadge();
      textarea.focus();
      scrollToBottom();
    }
  }

  // Inicializa estado visual
  if (isOpen) {
    modal.classList.add('visible');
    backdrop.classList.add('visible');
    fab.classList.add('active');
  }

  fab.addEventListener('click', toggleWidget);
  closeBtn.addEventListener('click', toggleWidget);
  backdrop.addEventListener('click', toggleWidget);

  // ── Import Service if not present ──
  let serviceLoaded = typeof AiAssistantService !== 'undefined';
  let servicePromise = null;

  if (!serviceLoaded) {
    servicePromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');

      // Resolve path robustly relative to the widget script position
      const scriptTags = document.getElementsByTagName('script');
      let basePath = '';
      for (let i = 0; i < scriptTags.length; i++) {
        if (scriptTags[i].src && scriptTags[i].src.includes('ai-chat-widget.js')) {
          basePath = scriptTags[i].src.substring(0, scriptTags[i].src.indexOf('js/components/ai-chat-widget.js'));
          break;
        }
      }

      s.src = (basePath || '') + 'js/services/modules/ai-assistant-service.js';
      s.onload = () => {
        serviceLoaded = true;
        resolve();
      };
      s.onerror = () => reject(new Error('Falha ao carregar AiAssistantService'));
      document.head.appendChild(s);
    });
  } else {
    servicePromise = Promise.resolve();
  }

  // ── Input handling ──

  textarea.addEventListener('input', () => {
    sendBtn.disabled = (!textarea.value.trim() && !attachedPdf) || isSending;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 80) + 'px';
  });

  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!sendBtn.disabled) handleSend();
    }
  });

  sendBtn.addEventListener('click', handleSend);

  // ── Suggestions ──
  document.getElementById('aiWidgetSuggestions').addEventListener('click', (e) => {
    const btn = e.target.closest('.ai-widget-suggestion');
    if (!btn) return;
    const query = btn.dataset.query;
    if (query) {
      textarea.value = query;
      textarea.dispatchEvent(new Event('input'));
      handleSend();
    }
  });

  function scrollToBottom() {
    requestAnimationFrame(() => {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    });
  }

  function saveHistory() {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-MAX_HISTORY_MESSAGES)));
    } catch (_) {
      // localStorage cheio ou indisponível — ignora silenciosamente
    }
  }

  // ── Create tool card ──
  function createToolCard(toolName, info) {
    const card = document.createElement('div');
    card.className = 'ai-widget-tool-card';
    card.dataset.category = info.category || 'tools';
    card.innerHTML = `
      <div class="ai-widget-tool-card-icon"><i class="${info.icon}"></i></div>
      <div class="ai-widget-tool-card-info">
        <div class="ai-widget-tool-card-name">${escapeHtml(info.name)}</div>
        <div class="ai-widget-tool-card-status">${escapeHtml(info.loadingText || 'Executando…')}</div>
      </div>
      <div class="ai-widget-tool-card-spinner is-loading">
        <div class="ai-widget-tool-pulse"></div>
      </div>
    `;
    return card;
  }

  function setToolCardStatus(card, status, text, elapsed) {
    const statusEl = card.querySelector('.ai-widget-tool-card-status');
    const spinner = card.querySelector('.ai-widget-tool-card-spinner');

    if (statusEl) {
        statusEl.textContent = elapsed ? `${text} · ${elapsed}` : text;
    }

    if (spinner) {
      spinner.classList.remove('is-loading');
      spinner.innerHTML = ''; // Remove pulse animation
      const icon = document.createElement('i');
      if (status === 'success') {
          icon.className = 'fas fa-check-circle animate-pop-in';
          card.classList.add('tool-success');
      } else {
          icon.className = 'fas fa-times-circle animate-pop-in';
          card.classList.add('tool-error');
      }
      spinner.appendChild(icon);
    }
  }

  function renderMessage(msg) {
    if (emptyState) emptyState.style.display = 'none';

    const msgEl = document.createElement('div');
    msgEl.className = `ai-widget-msg ${msg.role}`;

    if (msg.role === 'user') {
      const userName = getUserName();
      msgEl.innerHTML = `
        <div class="ai-widget-msg-avatar"><i class="fas fa-user"></i></div>
        <div class="ai-widget-msg-body">
          <span class="ai-widget-msg-name">${escapeHtml(userName)}</span>
          <div class="ai-widget-msg-bubble">
            ${msg.fileName ? `<div style="font-size:0.75rem;opacity:0.8;margin-bottom:4px;"><i class="fas fa-paperclip"></i> ${escapeHtml(msg.fileName)}</div>` : ''}
            ${escapeHtml(msg.content)}
          </div>
        </div>
      `;
    } else {
      msgEl.innerHTML = `
        <div class="ai-widget-msg-avatar"><i class="fas fa-leaf"></i></div>
        <div class="ai-widget-msg-body">
          <span class="ai-widget-msg-name">${AI_NAME}</span>
          <div class="ai-widget-msg-bubble"></div>
        </div>
      `;
      const bubble = msgEl.querySelector('.ai-widget-msg-bubble');

      // Renderiza Tools se houver
      if (msg.tools && msg.tools.length > 0) {
        const pipeline = document.createElement('div');
        pipeline.className = 'ai-widget-tool-pipeline';
        msg.tools.forEach(t => {
          const info = getToolInfo(t.name);
          const card = createToolCard(t.name, info);
          setToolCardStatus(card, t.status, t.statusText || (t.status === 'success' ? 'Concluído' : 'Erro'), t.elapsed);
          pipeline.appendChild(card);
        });
        bubble.appendChild(pipeline);
      }

      // Renderiza Conteúdo Markdown
      if (msg.content) {
        const contentDiv = document.createElement('div');
        contentDiv.className = 'ai-widget-md-content';
        contentDiv.innerHTML = renderMd(msg.content);
        bubble.appendChild(contentDiv);
      }
    }

    messagesContainer.appendChild(msgEl);
    scrollToBottom();
  }

  async function init() {
    try {
      await ensureMarked();
    } catch (e) {
      console.warn('Aviso: O widget de chat IA operará sem renderização de Markdown:', e.message);
    }

    // Pre-register SW so controller is ready before first send
    if (servicePromise) {
      servicePromise.then(() => {
        if (typeof AiAssistantService !== 'undefined') AiAssistantService.initSW();
      });
    } else if (typeof AiAssistantService !== 'undefined') {
      AiAssistantService.initSW();
    }

    // Persistent notification channel (catches job_complete/job_error on any page)
    if ('BroadcastChannel' in window) {
      notificationBc = new BroadcastChannel('safralogic_ai');
      notificationBc.onmessage = async (e) => {
        if (e.data.event !== 'job_complete' && e.data.event !== 'job_error') return;
        const job = await readLatestJobFromIdb();
        if (!job || job.status === 'read') return;
        patchLastEmptyAiBubble(job);
        if (e.data.event === 'job_complete' && !isOpen) showBadge();
        await markJobRead(job.jobId);
      };
    }

    if (messages.length > 0) {
      messages.forEach(renderMessage);
    }

    // Restaura badge se estava ativo antes da navegação
    if (!isOpen) restoreBadge();

    // Check for a background job that completed while user was on another page
    await checkAndResumeBackgroundJob();
  }
  init();


  // ── Send & Stream ──
  async function handleSend() {
    const userText = textarea.value.trim();
    if ((!userText && !attachedPdf) || isSending) return;

    isSending = true;
    sendBtn.disabled = true;
    textarea.value = '';
    textarea.style.height = 'auto';

    let apiText = userText;
    let userDisplay = userText;

    if (attachedPdf) {
      const fileBlock = attachedPdf.isImage ? attachedPdf.text : `[Arquivo anexado: ${attachedPdf.name}]\n\n${attachedPdf.text}`;
      apiText = userText ? `${fileBlock}\n\n---\n\n${userText}` : fileBlock;
      userDisplay = userText ? userText : `Analisar o arquivo: ${attachedPdf.name}`;
      fileChip.style.display = 'none';
    }

    const currentMsg = {
      role: 'user',
      content: userDisplay,
      fileName: attachedPdf ? attachedPdf.name : null
    };
    messages.push(currentMsg);
    saveHistory();

    // Hide empty state
    if (emptyState) emptyState.style.display = 'none';

    const userMsg = document.createElement('div');
    userMsg.className = 'ai-widget-msg user';
    const userName = getUserName();
    userMsg.innerHTML = `
      <div class="ai-widget-msg-avatar"><i class="fas fa-user"></i></div>
      <div class="ai-widget-msg-body">
        <span class="ai-widget-msg-name">${escapeHtml(userName)}</span>
        <div class="ai-widget-msg-bubble">
          ${currentMsg.fileName ? `<div style="font-size:0.75rem;opacity:0.8;margin-bottom:4px;"><i class="fas fa-paperclip"></i> ${escapeHtml(currentMsg.fileName)}</div>` : ''}
          ${escapeHtml(userDisplay)}
        </div>
      </div>
    `;
    messagesContainer.appendChild(userMsg);

    const attachedPdfData = attachedPdf;
    attachedPdf = null;

    // AI bubble (with typing)
    const aiMsg = document.createElement('div');
    aiMsg.className = 'ai-widget-msg ai';
    aiMsg.innerHTML = `
      <div class="ai-widget-msg-avatar"><i class="fas fa-leaf"></i></div>
      <div class="ai-widget-msg-body">
        <span class="ai-widget-msg-name">${AI_NAME}</span>
        <div class="ai-widget-msg-bubble" id="aiWidgetCurrentBubble">
          <div class="ai-widget-typing" id="aiWidgetTyping">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>
    `;
    messagesContainer.appendChild(aiMsg);
    scrollToBottom();

    const bubble = document.getElementById('aiWidgetCurrentBubble');
    const typingDots = document.getElementById('aiWidgetTyping');
    bubble.removeAttribute('id');
    typingDots.removeAttribute('id');

    // ── Stream state ──
    const aiMsgObj = { role: 'ai', content: '', tools: [] };
    messages.push(aiMsgObj);
    saveHistory(); // persiste o placeholder vazio para que outras páginas possam patchear via SW

    let contentAccum = '';
    let contentDiv = null;
    let buffer = '';
    let toolPipeline = null;
    let toolCards = {};
    let contentReady = false;

    // Tenta carregar marked.js em paralelo — não bloqueia o stream
    ensureMarked().catch(() => {});

    function ensureContentDiv() {
      if (!contentDiv) {
        contentDiv = document.createElement('div');
        contentDiv.className = 'ai-widget-md-content';
        bubble.appendChild(contentDiv);
      }
      return contentDiv;
    }

    function ensureToolPipeline() {
      // Sempre tenta remover o indicador de digitação ao iniciar qualquer tool card
      const td = bubble.querySelector('.ai-widget-typing');
      if (td) td.remove();

      if (!toolPipeline) {
        toolPipeline = document.createElement('div');
        toolPipeline.className = 'ai-widget-tool-pipeline';
        bubble.prepend(toolPipeline);
      }
      return toolPipeline;
    }

    function renderContentDiv() {
      if (!contentDiv || !contentAccum) return;
      contentDiv.innerHTML = renderMd(contentAccum);
      scrollToBottom();
    }

    function handleToolEvent(toolName, status, content) {
      const info = getToolInfo(toolName);
      ensureToolPipeline();

      if (status === 'running') {
        // Se já existe um card para esse tool, atualiza o status se houver content
        if (toolCards[toolName]) {
            if (content) {
                const statusEl = toolCards[toolName].card.querySelector('.ai-widget-tool-card-status');
                if (statusEl) statusEl.textContent = content;
            }
            return;
        }

        const card = createToolCard(toolName, info);
        if (content) {
            const statusEl = card.querySelector('.ai-widget-tool-card-status');
            if (statusEl) statusEl.textContent = content;
        }

        toolPipeline.appendChild(card);
        toolCards[toolName] = { card, startTime: Date.now(), hasContent: false };

        // Adiciona ao objeto persistente
        aiMsgObj.tools.push({ name: toolName, status: 'running' });

        scrollToBottom();
      } else if (status === 'success' || status === 'error') {
        const entry = toolCards[toolName];
        if (entry) {
          const elapsed = formatDuration(Date.now() - entry.startTime);
          let statusText = status === 'success' ? 'Concluído' : 'Erro na ferramenta';

          if (content) {
              statusText = content;
          } else if (status === 'success') {
            // Textos customizados de sucesso se não houver content
            if (toolName === 'callReviewerAgent') statusText = 'Laudo elaborado';
            else if (toolName === 'callOcrWorker') statusText = 'Dados extraídos';
            else if (toolName === 'interpretar_analise_solo') statusText = 'Análise concluída';
          }

          if (status === 'success') {
            // LLM ainda está gerando o texto — adia "Concluído" para o finalize()
            entry.finalText = statusText;
            entry.elapsed = elapsed;
            setToolCardStatus(entry.card, status, 'Formulando resposta…', null);
          } else {
            setToolCardStatus(entry.card, status, statusText, elapsed);
          }

          // Atualiza objeto persistente
          const toolData = aiMsgObj.tools.find(t => t.name === toolName);
          if (toolData) {
              toolData.status = status;
              toolData.statusText = statusText;
              toolData.elapsed = elapsed;
          }
        }
      } else if (status === 'processing' && content) {
        const entry = toolCards[toolName];
        if (entry) {
          const statusEl = entry.card.querySelector('.ai-widget-tool-card-status');
          if (statusEl) {
            // Se for o início do texto, limpa o "Processando..."
            if (!entry.hasContent) {
               statusEl.textContent = '';
               entry.hasContent = true;
            }
            statusEl.textContent += content;
            scrollToBottom();
          }
        }
      }
    }

    function processToken(token) {
      if (!contentReady) {
        contentReady = true;
        const td = bubble.querySelector('.ai-widget-typing');
        if (td) td.remove();
      }
      contentAccum += token;
      ensureContentDiv();
      renderContentDiv();
    }

    // ── Send via Service ──
    const filePayload = attachedPdfData ? {
        base64: attachedPdfData.base64,
        mimeType: attachedPdfData.mimeType
    } : null;

    try {
      if (servicePromise) await servicePromise;
      if (typeof AiAssistantService === 'undefined') throw new Error('AiAssistantService não está disponível.');

      AiAssistantService.sendMessage(apiText, filePayload, {
        onToken: (token) => {
          processToken(token);
        },
        onToolEvent: (toolName, status, content) => {
          handleToolEvent(toolName, status, content);
        },
        onComplete: () => {
          finalize();
        },
        onError: (err) => {
          handleError(err);
        }
      });
    } catch (err) {
      handleError(err);
    }

    function handleError(err) {
      const td = bubble.querySelector('.ai-widget-typing');
      if (td) td.remove();
      contentAccum = `**Erro:** ${htmlEsc(err.message)}`;
      ensureContentDiv();
      renderContentDiv();
      finalize();
    }

    function finalize() {
      // Finaliza tool cards que ficaram em estado intermediário ("Formulando resposta…")
      Object.values(toolCards).forEach(entry => {
        if (entry.finalText) {
          setToolCardStatus(entry.card, 'success', entry.finalText, entry.elapsed);
        }
      });

      // Limpeza vigorosa de qualquer estado de carregamento
      const typingIndicators = bubble.querySelectorAll('.ai-widget-typing');
      typingIndicators.forEach(el => el.remove());

      if (contentAccum) {
        ensureContentDiv();
        renderContentDiv();
        aiMsgObj.content = contentAccum;
      }

      saveHistory();

      isSending = false;
      sendBtn.disabled = !textarea.value.trim();

      // Auto-focus no campo de texto para facilitar a próxima interação
      if (isOpen) textarea.focus();
    }
  }


  async function extractFileText(file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (['txt', 'csv', 'md'].includes(ext)) return { text: await file.text(), images: [] };
      return { text: `[Arquivo: ${file.name}]`, images: [] };
  }
})();
