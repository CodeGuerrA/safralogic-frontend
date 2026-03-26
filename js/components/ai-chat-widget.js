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
  const API_ENDPOINT = 'http://localhost:8082/v1/agent/chat';

  // ── Tool Map (mesmo do assistente full) ──
  const TOOL_MAP = {
    callOcrAgent:        { name: 'Extração Visual (OCR)', icon: 'fas fa-eye', category: 'tools', loadingText: 'Extraindo dados da imagem…' },
    callAgronomicExpert: { name: 'Cérebro Agronômico', icon: 'fas fa-calculator', category: 'tools', loadingText: 'Processando cálculos…' },
    callReviewerAgent:   { name: 'Revisão Técnica',        icon: 'fas fa-clipboard-check', category: 'review', loadingText: 'Elaborando laudo técnico…' },
    calcular_necessidade_calagem: { name: 'Calagem (V%)',   icon: 'fas fa-flask',      category: 'tools' },
    calcular_calagem_al_ca_mg:    { name: 'Calagem (Al)',   icon: 'fas fa-flask',      category: 'tools' },
    recomendar_calcario:          { name: 'Recom. Calcário',icon: 'fas fa-mountain',   category: 'tools' },
    calcular_gessagem:            { name: 'Gessagem',       icon: 'fas fa-layer-group',category: 'tools' },
    calcular_saturacao_bases:     { name: 'Saturação Bases', icon: 'fas fa-chart-pie', category: 'tools' },
    calcular_relacao_ca_mg:       { name: 'Relação Ca:Mg',  icon: 'fas fa-balance-scale', category: 'tools' },
    recomendar_adubacao_npk:      { name: 'Adubação NPK',   icon: 'fas fa-seedling',  category: 'tools' },
    interpretar_analise_solo:     { name: 'Análise de Solo', icon: 'fas fa-microscope',category: 'tools', loadingText: 'Interpretando análise de solo…' },
    interpretar_micronutrientes:  { name: 'Micronutrientes', icon: 'fas fa-atom',      category: 'tools' },
    get_usage_guide:              { name: 'Guia de Uso',     icon: 'fas fa-book',      category: 'tools' },
  };

  function getToolInfo(name) {
    return TOOL_MAP[name] || { name: name, icon: 'fas fa-cog', category: 'tools', loadingText: 'Executando…' };
  }

  function formatDuration(ms) {
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  }

  function escapeHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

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
          <h6 class="ai-widget-header-title">SafraLogic AI</h6>
          <p class="ai-widget-header-subtitle">Assistente de Cálculos Agronômicos</p>
        </div>
        <button class="ai-widget-close-btn" id="aiWidgetCloseBtn" title="Fechar"><i class="fas fa-xmark"></i></button>
      </div>
      <div class="ai-widget-messages" id="aiWidgetMessages">
        <div class="ai-widget-empty" id="aiWidgetEmpty">
          <div class="ai-widget-empty-icon"><i class="fas fa-leaf"></i></div>
          <h6>Assistente Agronômico</h6>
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
      <div class="ai-widget-disclaimer">SafraLogic AI · Ferramentas MCP certificadas</div>
    `;
    document.body.appendChild(modal);

    // FAB
    const fab = document.createElement('button');
    fab.className = 'ai-widget-fab';
    fab.id = 'aiWidgetFab';
    fab.title = 'Assistente IA';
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

  let isOpen = false;
  let isSending = false;
  let attachedPdf = null;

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

      if (isImage) {
        const dataUrl = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = () => rej(new Error('Erro'));
          r.readAsDataURL(file);
        });
        fileText = `[Imagem: ${file.name} enviada para análise OCR]`;
        extractedImages = [dataUrl];
      } else {
        const result = await extractFileText(file);
        fileText = result.text;
        extractedImages = result.images;
      }

      attachedPdf = { name: file.name, text: fileText, images: extractedImages, isImage };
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

  // ── Load marked.js and pdf.js ──
  function ensureMarked() {
    return new Promise((resolve) => {
      if (window.marked && window.pdfjsLib) return resolve();
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/marked/marked.min.js';
      s.onload = () => {
        if (!window.pdfjsLib) {
           const p = document.createElement('script');
           p.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
           p.onload = () => resolve();
           p.onerror = () => resolve();
           document.head.appendChild(p);
        } else {
           resolve();
        }
      };
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }

  // ── Toggle Widget ──
  function toggleWidget() {
    isOpen = !isOpen;
    modal.classList.toggle('visible', isOpen);
    backdrop.classList.toggle('visible', isOpen);
    fab.classList.toggle('active', isOpen);
    if (isOpen) {
      textarea.focus();
      scrollToBottom();
    }
  }

  fab.addEventListener('click', toggleWidget);
  closeBtn.addEventListener('click', toggleWidget);
  backdrop.addEventListener('click', toggleWidget);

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

  // ── Create tool card ──
  function createToolCard(toolName, info) {
    const card = document.createElement('div');
    card.className = 'ai-widget-tool-card';
    card.dataset.category = info.category;
    card.innerHTML = `
      <div class="ai-widget-tool-card-icon"><i class="${info.icon}"></i></div>
      <div class="ai-widget-tool-card-info">
        <div class="ai-widget-tool-card-name">${escapeHtml(info.name)}</div>
        <div class="ai-widget-tool-card-status">${escapeHtml(info.loadingText || 'Executando…')}</div>
      </div>
      <div class="ai-widget-tool-card-spinner"></div>
    `;
    return card;
  }

  function setToolCardStatus(card, status, text, elapsed) {
    const statusEl = card.querySelector('.ai-widget-tool-card-status');
    const spinner = card.querySelector('.ai-widget-tool-card-spinner');
    if (statusEl) statusEl.textContent = elapsed ? `${text} · ${elapsed}` : text;
    if (spinner) {
      spinner.remove();
      const icon = document.createElement('i');
      icon.className = status === 'success' ? 'fas fa-check-circle' : 'fas fa-times-circle';
      card.appendChild(icon);
    }
  }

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
      const fileBlock = attachedPdf.isImage ? attachedPdf.text : `[Arquivo anexado: ${attachedPdf.name}]\\n\\n${attachedPdf.text}`;
      apiText = userText ? `${fileBlock}\\n\\n---\\n\\n${userText}` : fileBlock;
      userDisplay = userText ? userText : `Analisar o arquivo: ${attachedPdf.name}`;
      fileChip.style.display = 'none';
    }

    // Hide empty state
    if (emptyState) emptyState.style.display = 'none';

    const userMsg = document.createElement('div');
    userMsg.className = 'ai-widget-msg user';
    userMsg.innerHTML = `
      <div class="ai-widget-msg-avatar"><i class="fas fa-user"></i></div>
      <div class="ai-widget-msg-bubble">
        ${attachedPdf ? `<div style="font-size:0.75rem;opacity:0.8;margin-bottom:4px;"><i class="fas fa-paperclip"></i> ${escapeHtml(attachedPdf.name)}</div>` : ''}
        ${escapeHtml(userDisplay)}
      </div>
    `;
    messagesContainer.appendChild(userMsg);

    const requestImages = attachedPdf ? attachedPdf.images : undefined;
    attachedPdf = null;

    // AI bubble (with typing)
    const aiMsg = document.createElement('div');
    aiMsg.className = 'ai-widget-msg ai';
    aiMsg.innerHTML = `
      <div class="ai-widget-msg-avatar"><i class="fas fa-leaf"></i></div>
      <div class="ai-widget-msg-bubble" id="aiWidgetCurrentBubble">
        <div class="ai-widget-typing" id="aiWidgetTyping">
          <span></span><span></span><span></span>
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
    let contentAccum = '';
    let contentDiv = null;
    let buffer = '';
    let toolPipeline = null;
    let toolCards = {};
    let contentReady = false;

    await ensureMarked();

    function ensureContentDiv() {
      if (!contentDiv) {
        contentDiv = document.createElement('div');
        bubble.appendChild(contentDiv);
      }
      return contentDiv;
    }

    function ensureToolPipeline() {
      if (!toolPipeline) {
        const td = bubble.querySelector('.ai-widget-typing');
        if (td) td.remove();
        toolPipeline = document.createElement('div');
        toolPipeline.className = 'ai-widget-tool-pipeline';
        bubble.appendChild(toolPipeline);
      }
      return toolPipeline;
    }

    function renderContentDiv() {
      if (!contentDiv || !contentAccum) return;
      if (window.marked) {
        contentDiv.innerHTML = marked.parse(contentAccum);
      } else {
        contentDiv.textContent = contentAccum;
      }
      scrollToBottom();
    }

    function handleToolEvent(toolName, status, content) {
      const info = getToolInfo(toolName);
      ensureToolPipeline();

      if (status === 'running') {
        // Se já existe um card para esse tool (por algum retry ou evento duplicado), não criamos outro
        if (toolCards[toolName]) return;

        const card = createToolCard(toolName, info);
        toolPipeline.appendChild(card);
        toolCards[toolName] = { card, startTime: Date.now(), hasContent: false };
        scrollToBottom();
      } else if (status === 'success' || status === 'error') {
        const entry = toolCards[toolName];
        if (entry) {
          const elapsed = formatDuration(Date.now() - entry.startTime);
          let statusText = 'Concluído';
          
          if (status === 'error') {
            statusText = 'Erro na ferramenta';
          } else {
            // Textos customizados de sucesso
            if (toolName === 'callReviewerAgent') statusText = 'Laudo elaborado';
            else if (toolName === 'callOcrAgent') statusText = 'Dados extraídos';
            else if (toolName === 'interpretar_analise_solo') statusText = 'Análise concluída';
          }

          setToolCardStatus(entry.card, status, statusText, elapsed);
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
      if (!contentReady && toolPipeline) {
        contentReady = true;
        const td = bubble.querySelector('.ai-widget-typing');
        if (td) td.remove();
      }
      contentAccum += token;
      if (!contentReady) {
        const td = bubble.querySelector('.ai-widget-typing');
        if (td) td.remove();
        contentReady = true;
      }
      ensureContentDiv();
      renderContentDiv();
    }

    // ── Fetch SSE ──
    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensagem: apiText, images: requestImages || [] })
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop();

        for (const event of events) {
          const lines = event.split('\n').filter(l => l.startsWith('data:'));
          for (const line of lines) {
            const jsonStr = line.slice(5).trim();
            if (!jsonStr || jsonStr === '[DONE]') continue;
            try {
              const parsed = JSON.parse(jsonStr);
              if (parsed.type === 'tool_event') {
                handleToolEvent(parsed.tool, parsed.status, parsed.content);
              } else if (parsed.content !== undefined) {
                processToken(parsed.content);
              }
            } catch {
              processToken(jsonStr);
            }
          }
        }
      }

      // Resíduo
      if (buffer) {
        const lines = buffer.split('\n').filter(l => l.startsWith('data:'));
        for (const line of lines) {
          const jsonStr = line.slice(5).trim();
          if (!jsonStr || jsonStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.type === 'tool_event') {
              handleToolEvent(parsed.tool, parsed.status, parsed.content);
            } else if (parsed.content !== undefined) {
              processToken(parsed.content);
            }
          } catch {
            processToken(jsonStr);
          }
        }
      }

    } catch (err) {
      const td = bubble.querySelector('.ai-widget-typing');
      if (td) td.remove();
      contentAccum = `**Erro:** ${escapeHtml(err.message)}`;
      ensureContentDiv();
      renderContentDiv();
    } finally {
      const td = bubble.querySelector('.ai-widget-typing');
      if (td) td.remove();
      if (contentAccum) {
        ensureContentDiv();
        renderContentDiv();
      }
      isSending = false;
      sendBtn.disabled = !textarea.value.trim();
    }
  }

  async function extractFileText(file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'pdf') {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let text = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          text += content.items.map(item => item.str).join(' ') + '\\n';
        }
        let images = [];
        if (text.trim().length < 50) {
           text = `[PDF Escaneado processado via Vision OCR]`;
           const maxPages = Math.min(pdf.numPages, 3);
           for (let i = 1; i <= maxPages; i++) {
              const page = await pdf.getPage(i);
              const viewport = page.getViewport({ scale: 1.5 });
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              canvas.width = viewport.width; canvas.height = viewport.height;
              await page.render({ canvasContext: ctx, viewport: viewport }).promise;
              images.push(canvas.toDataURL('image/jpeg', 0.8));
           }
        }
        return { text: text.trim(), images: images };
      }
      if (['txt', 'csv', 'md'].includes(ext)) return { text: await file.text(), images: [] };
      return { text: `[Arquivo: ${file.name}]`, images: [] };
  }
})();
