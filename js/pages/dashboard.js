/**
 * SafraLogic — Dashboard / Agendamento Controller
 *
 * Calendário visual para agendar operações e manejos vinculados a talhão.
 * Cada evento mostra: tipo de operação, talhão, fazenda e produtor.
 */
var DashboardController = (function () {
    'use strict';

    // ── Cache de dados (lookup rápido) ─────────────────────────
    var cache = { fields: {}, properties: {}, producers: {} };

    // ── Referências DOM ────────────────────────────────────────
    var calendarEl = document.getElementById('calendar');
    var eventCountEl = document.getElementById('eventCount');

    // ── FullCalendar instance ──────────────────────────────────
    var calendar = null;

    // ── ID da operação selecionada (para detail/edit/delete) ───
    var selectedOpId = null;

    // ── Bootstrap Modals ───────────────────────────────────────
    var detailModal = null;
    var formModal = null;

    // ── Refs Colheita (cached on init) ─────────────────────────
    var harvestEls = null;

    // ═══════════════════════════════════════════════════════════
    //  CORES E ÍCONES POR TIPO
    // ═══════════════════════════════════════════════════════════
    var TYPE_COLORS = {
        'Plantio':       '#10B981',
        'Pulverização':  '#EF4444',
        'Aplicação':     '#EF4444',
        'Adubação':      '#8B5CF6',
        'Colheita':      '#F59E0B',
        'Calagem':       '#06B6D4'
    };

    var TYPE_ICONS = {
        'Plantio':       'fa-seedling',
        'Pulverização':  'fa-spray-can',
        'Aplicação':     'fa-spray-can',
        'Adubação':      'fa-flask',
        'Colheita':      'fa-wheat-awn',
        'Calagem':       'fa-mountain'
    };

    function getColor(tipo) {
        if (!tipo) return '#3B82F6';
        var tipoLower = tipo.toLowerCase();
        var keys = Object.keys(TYPE_COLORS);
        for (var i = 0; i < keys.length; i++) {
            if (tipoLower.indexOf(keys[i].toLowerCase()) !== -1) return TYPE_COLORS[keys[i]];
        }
        return '#3B82F6';
    }

    function getIcon(tipo) {
        if (!tipo) return 'fa-gear';
        var tipoLower = tipo.toLowerCase();
        var keys = Object.keys(TYPE_ICONS);
        for (var i = 0; i < keys.length; i++) {
            if (tipoLower.indexOf(keys[i].toLowerCase()) !== -1) return TYPE_ICONS[keys[i]];
        }
        return 'fa-gear';
    }

    // ═══════════════════════════════════════════════════════════
    //  CONTEXT: resolve talhão → fazenda → produtor
    // ═══════════════════════════════════════════════════════════
    function resolveContext(fieldId) {
        var field = cache.fields[fieldId] || { name: 'Desconhecido', propertyId: null };
        var property = cache.properties[field.propertyId] || { name: '—', producerId: null };
        var producer = cache.producers[property.producerId] || { name: '—' };
        return { field: field, property: property, producer: producer };
    }

    // ═══════════════════════════════════════════════════════════
    //  INIT (async)
    // ═══════════════════════════════════════════════════════════
    async function init() {
        detailModal = new bootstrap.Modal(document.getElementById('eventDetailModal'));
        formModal = new bootstrap.Modal(document.getElementById('operationFormModal'));

        // Cache elementos Colheita uma única vez
        harvestEls = {
            produtoLabel:     document.getElementById('opFormProdutoLabel'),
            produtoInput:     document.getElementById('opFormProduto'),
            dosagemLabel:     document.getElementById('opFormDosagemLabel'),
            dosagemInput:     document.getElementById('opFormDosagem'),
            umidadeContainer: document.getElementById('opFormUmidadeContainer'),
            destinoContainer: document.getElementById('opFormDestinoContainer')
        };

        await loadContextData();
        populateFieldSelect();
        await initCalendar();
        bindEvents();
        
    }

    // ═══════════════════════════════════════════════════════════
    //  LOAD DATA (cache) — async
    // ═══════════════════════════════════════════════════════════
    async function loadContextData() {
        try {
            // PADRÃO RESILIENTE: Cada chamada tem seu catch para não quebrar o dashboard todo
            var results = await Promise.all([
                FieldService.getAll().catch(function(e) { console.error('Erro fields:', e); return []; }),
                PropertyService.getAll().catch(function(e) { console.error('Erro properties:', e); return []; }),
                ProducerService.getAll().catch(function(e) { console.error('Erro producers:', e); return []; })
            ]);

            // Com a normalização do ApiClient, results[N] já é o array limpo
            (results[0] || []).forEach(function (f) { cache.fields[f.id] = f; });
            (results[1] || []).forEach(function (p) { cache.properties[p.id] = p; });
            (results[2] || []).forEach(function (p) { cache.producers[p.id] = p; });
        } catch (e) {
            console.error('Erro inesperado no contexto:', e);
            NotificationSystem.error('Erro ao processar dados do agendamento.', 'Falha no Carregamento');
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  CALENDAR
    // ═══════════════════════════════════════════════════════════
    async function loadEvents() {
        try {
            var ops = await OperationService.getAll() || [];
            // FILTER: Mostra apenas pendentes (status != 'completed')
            var activeOps = ops.filter(function(op) {
                return op.status !== 'completed';
            });
            
            var events = activeOps.map(function (op) { return mapOpToEvent(op); });
            updateEventCount(events.length);
            return events;
        } catch (e) {
            console.error('Erro ao carregar operações:', e);
            NotificationSystem.error('Não foi possível carregar as operações.', 'Falha no Carregamento');
            return [];
        }
    }

    function mapOpToEvent(op) {
        var ctx = resolveContext(op.fieldId);
        var color = getColor(op.tipo);
        return {
            id: op.id,
            title: op.tipo,
            start: op.date + 'T' + (op.hora || '08:00') + ':00',
            display: 'block',
            backgroundColor: color,
            borderColor: color,
            extendedProps: {
                fieldId: op.fieldId,
                fieldName: ctx.field.name,
                farmName: ctx.property.name,
                producerName: ctx.producer.name,
                tipo: op.tipo,
                produto: op.produto || '',
                dosagem: op.dosagem || '',
                area: op.area || '',
                equipamento: op.equipamento || '',
                operador: op.operador || '',
                estimativa: op.estimativa || '',
                umidade: op.umidade || '',
                destino: op.destino || ''
            }
        };
    }

    async function initCalendar() {
        var events = await loadEvents();

        calendar = new FullCalendar.Calendar(calendarEl, {
            locale: 'pt-br',
            // Card 4: manter apenas a visualizacao padrao (sem botoes Mes/Semana/Dia)
            initialView: 'dayGridMonth',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: ''
            },
            buttonText: {
                today: 'Hoje'
            },
            height: 'auto',
            editable: true,
            eventStartEditable: true,
            eventDurationEditable: true,
            selectable: true,
            dragScroll: true,
            snapDuration: '00:15:00',
            eventDragMinDistance: 5,
            longPressDelay: 500,
            events: events,

            // Seleção de range (click-drag no vazio) → abrir modal de criação
            select: function (info) {
                openCreateModal(info.startStr.substring(0, 10));
                calendar.unselect();
            },

            // Clique numa data → abrir modal de criação com data preenchida
            dateClick: function (info) {
                openCreateModal(info.dateStr);
            },

            // Clique no evento → modal de detalhe
            eventClick: function (info) {
                info.jsEvent.preventDefault();
                showEventDetails(info.event);
            },

            // Drag & drop → atualiza data da operação com opção de desfazer
            eventDrop: function (info) {
                var newDate = info.event.start;
                var dateStr = newDate.getFullYear() + '-' +
                    String(newDate.getMonth() + 1).padStart(2, '0') + '-' +
                    String(newDate.getDate()).padStart(2, '0');
                var hora = String(newDate.getHours()).padStart(2, '0') + ':' +
                    String(newDate.getMinutes()).padStart(2, '0');

                var oldDate = info.oldEvent.start;
                var oldDateStr = oldDate.getFullYear() + '-' +
                    String(oldDate.getMonth() + 1).padStart(2, '0') + '-' +
                    String(oldDate.getDate()).padStart(2, '0');
                var oldHora = String(oldDate.getHours()).padStart(2, '0') + ':' +
                    String(oldDate.getMinutes()).padStart(2, '0');

                OperationService.getById(info.event.id)
                    .then(function (op) {
                        var oldOp = Object.assign({}, op);
                        op.date = dateStr;
                        op.hora = hora;
                        return OperationService.update(op.id, op).then(function () {
                            var fmtDate = dateStr.split('-').reverse().join('/');
                            NotificationSystem.showWithAction(
                                'info',
                                'Operação reagendada para ' + fmtDate,
                                'Reagendado',
                                'Desfazer',
                                function () {
                                    oldOp.date = oldDateStr;
                                    oldOp.hora = oldHora;
                                    OperationService.update(oldOp.id, oldOp)
                                        .then(function () {
                                            info.revert();
                                            NotificationSystem.success('Operação restaurada com sucesso.', 'Reagendamento Desfeito');
                                        })
                                        .catch(function () {
                                            NotificationSystem.error('Não foi possível desfazer o reagendamento.', 'Erro ao Desfazer');
                                        });
                                },
                                8000
                            );
                        });
                    })
                    .catch(function (err) {
                        console.error('Erro ao reagendar:', err);
                        NotificationSystem.error('Não foi possível reagendar a operação.', 'Erro ao Reagendar');
                        info.revert();
                    });
            },

            // Resize de duração → salva novo horário final
            eventResize: function (info) {
                var endDate = info.event.end;
                var horaFim = String(endDate.getHours()).padStart(2, '0') + ':' +
                    String(endDate.getMinutes()).padStart(2, '0');

                OperationService.getById(info.event.id)
                    .then(function (op) {
                        op.horaFim = horaFim;
                        return OperationService.update(op.id, op);
                    })
                    .then(function () {
                        NotificationSystem.success('Duração atualizada com sucesso.', 'Duração Atualizada');
                    })
                    .catch(function (err) {
                        console.error('Erro ao atualizar duração:', err);
                        NotificationSystem.error('Não foi possível atualizar a duração da operação.', 'Erro ao Atualizar');
                        info.revert();
                    });
            },

            // Renderização customizada dos eventos
            eventContent: function (arg) {
                var props = arg.event.extendedProps;
                var isMonth = arg.view.type === 'dayGridMonth';
                var html = '';

                if (isMonth) {
                    html =
                        '<div class="cal-ev-month">' +
                            '<span class="cal-ev-dot" style="background:' + arg.event.backgroundColor + '"></span>' +
                            '<span class="cal-ev-title">' + escapeHtml(arg.event.title) + '</span>' +
                            '<span class="cal-ev-sub">' + escapeHtml(props.fieldName) + '</span>' +
                        '</div>';
                } else {
                    html =
                        '<div class="cal-ev-time">' +
                            '<div class="cal-ev-title">' + escapeHtml(arg.event.title) + '</div>' +
                            '<div class="cal-ev-sub">' + escapeHtml(props.fieldName) + ' · ' + escapeHtml(props.farmName) + '</div>' +
                            '<div class="cal-ev-sub">' + escapeHtml(props.producerName) + '</div>' +
                        '</div>';
                }

                return { html: html };
            }
        });

        calendar.render();
    }

    async function refreshCalendar() {
        calendar.removeAllEvents();
        var events = await loadEvents();
        calendar.addEventSource(events);
    }

    function updateEventCount(n) {
        if (eventCountEl) {
            eventCountEl.textContent = n + (n === 1 ? ' operação' : ' operações');
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  DETAIL MODAL
    // ═══════════════════════════════════════════════════════════
    function showEventDetails(event) {
        selectedOpId = event.id;
        var props = event.extendedProps;
        var color = event.backgroundColor;

        // Header
        var headerEl = document.getElementById('detailHeader');
        headerEl.style.background = 'linear-gradient(135deg, ' + color + ' 0%, ' + darkenColor(color, 20) + ' 100%)';

        document.getElementById('detailIcon').innerHTML = '<i class="fas ' + getIcon(props.tipo) + '"></i>';
        document.getElementById('detailTipo').textContent = props.tipo;
        document.getElementById('detailTitle').textContent = props.produto || props.tipo;

        // Contexto
        document.getElementById('detailProducer').textContent = props.producerName;
        document.getElementById('detailFarm').textContent = props.farmName;
        document.getElementById('detailField').textContent = props.fieldName;

        var dt = event.start;
        var dateStr = dt.toLocaleDateString('pt-BR') + ' às ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        document.getElementById('detailDateTime').textContent = dateStr;

        // Extras
        var extrasEl = document.getElementById('detailExtras');
        var isColheita = props.tipo && props.tipo.toLowerCase() === 'colheita';
        var rows = [];
        if (isColheita && props.estimativa) {
             rows.push({ label: 'Estimativa', value: props.estimativa });
        } else if (props.dosagem) {
             rows.push({ label: 'Dosagem', value: props.dosagem });
        }
        if (props.area) rows.push({ label: 'Área', value: props.area + ' ha' });
        if (props.equipamento) rows.push({ label: 'Equipamento', value: props.equipamento });
        if (props.operador) rows.push({ label: 'Operador', value: props.operador });
        if (isColheita && props.umidade) rows.push({ label: 'Umidade do Grão', value: props.umidade + '%' });
        if (isColheita && props.destino) rows.push({ label: 'Destino/Armazenamento', value: props.destino });

        if (rows.length) {
            var html = '<div class="detail-extra-grid">';
            rows.forEach(function (r) {
                html += '<div class="extra-row"><span class="extra-label">' + r.label + '</span><span class="extra-value">' + escapeHtml(r.value) + '</span></div>';
            });
            html += '</div>';
            extrasEl.innerHTML = html;
            extrasEl.style.display = '';
        } else {
            extrasEl.style.display = 'none';
        }

        detailModal.show();
    }

    // ═══════════════════════════════════════════════════════════
    //  FORM MODAL (criar / editar)
    // ═══════════════════════════════════════════════════════════
    function openCreateModal(dateStr) {
        resetForm();
        document.getElementById('formModalTitle').textContent = 'Nova Operação';
        if (dateStr) {
            document.getElementById('opFormDate').value = dateStr;
        }
        formModal.show();
    }

    async function openEditModal(opId) {
        resetForm();
        document.getElementById('formModalTitle').textContent = 'Editar Operação';
        try {
            var op = await OperationService.getById(opId);
            document.getElementById('opFormId').value = op.id;
            document.getElementById('opFormDate').value = op.date || '';
            document.getElementById('opFormTime').value = (op.hora || '08:00').substring(0, 5);
            document.getElementById('opFormField').value = op.fieldId || '';
            document.getElementById('opFormProduto').value = op.produto || '';
            document.getElementById('opFormDosagem').value = op.dosagem || '';
            document.getElementById('opFormArea').value = op.area || '';
            document.getElementById('opFormEquipamento').value = op.equipamento || '';
            document.getElementById('opFormOperador').value = op.operador || '';
            document.getElementById('opFormUmidade').value = op.umidade || '';
            document.getElementById('opFormDestino').value = op.destino || '';

            selectType(op.tipo);
            updateFieldPreview(op.fieldId);

            formModal.show();
        } catch (e) {
            console.error('Erro ao carregar operação:', e);
            NotificationSystem.error('Não foi possível carregar os dados da operação.', 'Falha no Carregamento');
        }
    }

    // Centraliza todas as mudanças visuais específicas de Colheita
    function setHarvestMode(enabled) {
        harvestEls.produtoLabel.textContent       = enabled ? 'Cultura / Variedade'                  : 'Produto / Descrição';
        harvestEls.produtoInput.placeholder       = enabled ? 'Ex: Soja TMG 7062 IPRO, Milho 30F53' : 'Ex: Engeo Pleno, NPK 04-14-08...';
        harvestEls.dosagemLabel.textContent       = enabled ? 'Estimativa de Produtividade (sc/ha)'  : 'Dosagem';
        harvestEls.dosagemInput.placeholder       = enabled ? 'Ex: 60 sc/ha'                         : 'Ex: 200 mL/ha';
        harvestEls.umidadeContainer.style.display = enabled ? '' : 'none';
        harvestEls.destinoContainer.style.display = enabled ? '' : 'none';
    }

    function selectType(tipo) {
        var btns = document.querySelectorAll('#opTypeSelector .op-type-btn');
        var matched = false;
        btns.forEach(function (btn) {
            btn.classList.remove('active');
            var btnTipo = btn.getAttribute('data-tipo').toLowerCase();
            if (tipo && tipo.toLowerCase().indexOf(btnTipo) !== -1) {
                btn.classList.add('active');
                document.getElementById('opFormTipo').value = btn.getAttribute('data-tipo');
                matched = true;
            }
        });
        if (!matched && tipo) {
            var outroBtn = document.querySelector('#opTypeSelector .op-type-btn[data-tipo="Outro"]');
            if (outroBtn) {
                outroBtn.classList.add('active');
                document.getElementById('opFormTipo').value = tipo;
            }
        }

        setHarvestMode(tipo && tipo.toLowerCase() === 'colheita');
        updateWeatherPanel();
    }

    // ── Previsão inline no formulário ──────────────────────────────────
    // Aparece assim que tipo + talhão + data estão preenchidos, para o agrônomo
    // trocar a data ANTES de preencher o resto. Não bloqueia o salvamento: ele
    // conhece a região melhor que a previsão, e travar o cadastro por uma
    // informação acessória faz abandonar a ferramenta.

    var weatherRequestToken = 0;

    /**
     * Monta o painel com nós do DOM e textContent.
     *
     * Nada de innerHTML aqui: o texto de indisponibilidade carrega a cidade e o
     * estado da fazenda, que são digitados pelo usuário. Concatenar isso em HTML
     * abriria XSS armazenado — bastaria cadastrar uma fazenda com tag no nome da
     * cidade para o script rodar em todo agendamento daquele talhão.
     */
    var WEATHER_LINE_STAGGER_MS = 45;

    function openWeatherWrap() {
        var wrap = document.getElementById('opWeatherWrap');
        if (wrap) wrap.classList.add('is-open');
    }

    /**
     * Monta o painel com nós do DOM e textContent.
     *
     * Nada de innerHTML aqui: o texto de indisponibilidade carrega a cidade e o
     * estado da fazenda, que são digitados pelo usuário. Concatenar isso em HTML
     * abriria XSS armazenado — bastaria cadastrar uma fazenda com tag no nome da
     * cidade para o script rodar em todo agendamento daquele talhão.
     */
    function renderWeatherPanel(lines, dataLine, variant) {
        var panel = document.getElementById('opWeatherPanel');
        if (!panel) return;

        panel.className = 'op-weather op-weather--' + variant;
        panel.replaceChildren();

        lines.forEach(function (line, index) {
            var row = document.createElement('div');
            row.className = 'op-weather-verdict';
            // Cascata: o veredito principal chega primeiro, os complementos atrás.
            row.style.animationDelay = (index * WEATHER_LINE_STAGGER_MS) + 'ms';

            if (line.icon) {
                var icon = document.createElement('i');
                icon.className = 'op-weather-icon ' + line.icon;
                icon.setAttribute('aria-hidden', 'true');
                row.appendChild(icon);
            }

            var text = document.createElement('span');
            text.textContent = line.text;
            row.appendChild(text);
            panel.appendChild(row);
        });

        if (dataLine) {
            var data = document.createElement('div');
            data.className = 'op-weather-data';
            data.style.animationDelay = (lines.length * WEATHER_LINE_STAGGER_MS) + 'ms';
            data.textContent = dataLine;
            panel.appendChild(data);
        }

        openWeatherWrap();
    }

    function renderWeatherLoading() {
        var panel = document.getElementById('opWeatherPanel');
        if (!panel) return;

        panel.className = 'op-weather op-weather--unknown';
        panel.replaceChildren();

        var row = document.createElement('div');
        row.className = 'op-weather-verdict op-weather-loading';

        var icon = document.createElement('i');
        icon.className = 'op-weather-icon fas fa-circle-notch';
        icon.setAttribute('aria-hidden', 'true');
        row.appendChild(icon);

        var text = document.createElement('span');
        text.textContent = 'Consultando a previsão para esta data…';
        row.appendChild(text);

        panel.appendChild(row);
        openWeatherWrap();
    }

    /**
     * Fecha animando: a altura volta a zero pela transição do grid, e só depois
     * o conteúdo é limpo — apagar antes faria o painel sumir num frame.
     */
    function hideWeatherPanel() {
        var wrap = document.getElementById('opWeatherWrap');
        var panel = document.getElementById('opWeatherPanel');
        if (!wrap || !panel) return;
        if (!wrap.classList.contains('is-open')) { panel.replaceChildren(); return; }

        wrap.classList.remove('is-open');
        setTimeout(function () {
            if (!wrap.classList.contains('is-open')) panel.replaceChildren();
        }, 260);
    }

    async function updateWeatherPanel() {
        var tipo = document.getElementById('opFormTipo').value;
        var fieldId = document.getElementById('opFormField').value;
        var date = document.getElementById('opFormDate').value;

        if (!tipo || !fieldId || !date) { hideWeatherPanel(); return; }

        // Descarta resposta de consulta antiga: trocar a data rápido dispara
        // várias chamadas, e a última a chegar pode não ser a última pedida.
        var token = ++weatherRequestToken;
        renderWeatherLoading();

        var assessment = await WeatherService.assessOperation(fieldId, tipo, date);
        if (token !== weatherRequestToken) return;

        renderWeatherPanel(
            WeatherService.panelLines(assessment),
            WeatherService.panelDataLine(assessment),
            WeatherService.panelVariant(assessment)
        );
    }

    async function saveOperation() {
        var id = document.getElementById('opFormId').value;
        var tipo = document.getElementById('opFormTipo').value;
        var fieldId = document.getElementById('opFormField').value;
        var date = document.getElementById('opFormDate').value;
        var hora = document.getElementById('opFormTime').value || '08:00';
        var produto = document.getElementById('opFormProduto').value;
        var dosagem = document.getElementById('opFormDosagem').value;
        var area = document.getElementById('opFormArea').value;
        var equipamento = document.getElementById('opFormEquipamento').value;
        var operador = document.getElementById('opFormOperador').value;
        var umidade = document.getElementById('opFormUmidade').value;
        var destino = document.getElementById('opFormDestino').value;

        // Validação agrupada
        var missingFields = [];
        if (!tipo) missingFields.push('Tipo de Operação');
        if (!fieldId) missingFields.push('Talhão');
        if (!date) missingFields.push('Data');
        if (missingFields.length > 0) {
            NotificationSystem.warning('Preencha os campos obrigatórios: ' + missingFields.join(', ') + '.', 'Campos Obrigatórios');
            return;
        }

        var activeCycle = await CycleService.getActiveCycle(parseInt(fieldId));

        var data = {
            fieldId: fieldId,
            tipo: tipo,
            date: date,
            hora: hora,
            produto: produto,
            dosagem: dosagem,
            area: area,
            equipamento: equipamento,
            operador: operador,
            umidade: umidade,
            destino: destino,
            cycleId: activeCycle ? activeCycle.id : null
        };

        // CORREÇÃO: Para Colheita, o campo visível no form como "Dosagem" é na verdade "Estimativa"
        if (tipo === 'Colheita') {
            data.estimativa = dosagem; // Salva o valor no campo correto
            data.dosagem = '';         // Limpa o campo dosagem para não confundir
        }

        try {
            if (id) {
                var current = await OperationService.getById(id);
                Object.assign(current, data);
                await OperationService.update(id, current);
                NotificationSystem.success('Operação atualizada com sucesso!', 'Operação Atualizada');
            } else {
                await OperationService.create(data);
                NotificationSystem.success('Operação agendada com sucesso!', 'Agendamento Criado');
            }

            formModal.hide();
            await refreshCalendar();
        } catch (e) {
            console.error('Erro ao salvar:', e);
            NotificationSystem.error('Não foi possível salvar a operação.', 'Erro ao Salvar');
        }
    }

    async function deleteOperation(opId) {
        NotificationSystem.confirm({
            title: 'Excluir Operação',
            message: 'Esta operação será removida permanentemente do calendário.',
            confirmText: 'Excluir',
            confirmClass: 'btn-danger',
            onConfirm: async function() {
                try {
                    await OperationService.delete(opId);
                    NotificationSystem.success('Operação excluída com sucesso!', 'Operação Excluída');
                    detailModal.hide();
                    await refreshCalendar();
                } catch (e) {
                    console.error('Erro ao excluir:', e);
                    NotificationSystem.error('Não foi possível excluir a operação.', 'Erro ao Excluir');
                }
            }
        });
    }

    function resetForm() {
        document.getElementById('operationForm').reset();
        document.getElementById('opFormId').value = '';
        document.getElementById('opFormTipo').value = '';
        document.getElementById('opFormTime').value = '08:00';
        document.querySelectorAll('#opTypeSelector .op-type-btn').forEach(function (btn) {
            btn.classList.remove('active');
        });
        var preview = document.getElementById('fieldContextPreview');
        if (preview) { preview.style.display = 'none'; preview.innerHTML = ''; }

        // Sem isto o modal reabriria mostrando a previsão do agendamento anterior.
        hideWeatherPanel();
        setHarvestMode(false);
    }

    // ═══════════════════════════════════════════════════════════
    //  POPULATE SELECT (talhões agrupados por fazenda)
    // ═══════════════════════════════════════════════════════════
    function populateFieldSelect() {
        var select = document.getElementById('opFormField');
        select.innerHTML = '<option value="">Selecione o talhão...</option>';

        var groups = {};
        var fieldsArr = Object.keys(cache.fields).map(function (k) { return cache.fields[k]; });

        fieldsArr.forEach(function (f) {
            var prop = cache.properties[f.propertyId];
            var groupName = prop ? prop.name : 'Sem Fazenda';
            if (!groups[groupName]) groups[groupName] = [];
            groups[groupName].push(f);
        });

        Object.keys(groups).forEach(function (farmName) {
            var optgroup = document.createElement('optgroup');
            optgroup.label = farmName;
            groups[farmName].forEach(function (f) {
                var opt = document.createElement('option');
                opt.value = f.id;
                opt.textContent = f.name + (f.area ? ' (' + f.area + ' ha)' : '');
                optgroup.appendChild(opt);
            });
            select.appendChild(optgroup);
        });
    }

    function updateFieldPreview(fieldId) {
        var preview = document.getElementById('fieldContextPreview');
        if (!fieldId) { preview.style.display = 'none'; return; }
        var ctx = resolveContext(fieldId);
        preview.innerHTML =
            '<i class="fas fa-user-tie"></i> ' + escapeHtml(ctx.producer.name) +
            ' &nbsp;&middot;&nbsp; <i class="fas fa-warehouse"></i> ' + escapeHtml(ctx.property.name) +
            ' &nbsp;&middot;&nbsp; <i class="fas fa-draw-polygon"></i> ' + escapeHtml(ctx.field.name);
        preview.style.display = '';
    }

    // ═══════════════════════════════════════════════════════════
    //  EVENT BINDING
    // ═══════════════════════════════════════════════════════════
    function bindEvents() {
        // Botão "Nova Operação"
        document.getElementById('btn-new-operation').addEventListener('click', function () {
            openCreateModal();
        });

        // Type selector buttons
        document.querySelectorAll('#opTypeSelector .op-type-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                selectType(btn.getAttribute('data-tipo'));
            });
        });

        // Salvar operação
        document.getElementById('btnSaveOperation').addEventListener('click', function () {
            saveOperation();
        });

        // Editar (do modal de detalhe)
        document.getElementById('btnEditEvent').addEventListener('click', function () {
            detailModal.hide();
            setTimeout(function () { openEditModal(selectedOpId); }, 300);
        });

        // Excluir
        document.getElementById('btnDeleteEvent').addEventListener('click', function () {
            deleteOperation(selectedOpId);
        });

        // Field select → preview de contexto
        document.getElementById('opFormField').addEventListener('change', function () {
            updateFieldPreview(this.value);
            updateWeatherPanel();
        });

        // Previsão consultada assim que os três dados existem, para o agrônomo
        // trocar a data antes de preencher o resto do formulário.
        document.getElementById('opFormDate').addEventListener('change', updateWeatherPanel);
    }


    // ═══════════════════════════════════════════════════════════
    //  UTILS
    // ═══════════════════════════════════════════════════════════
    function escapeHtml(str) {
        if (!str) return '';
        var div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function darkenColor(hex, percent) {
        hex = hex.replace('#', '');
        var r = parseInt(hex.substring(0, 2), 16);
        var g = parseInt(hex.substring(2, 4), 16);
        var b = parseInt(hex.substring(4, 6), 16);
        r = Math.max(0, Math.floor(r * (1 - percent / 100)));
        g = Math.max(0, Math.floor(g * (1 - percent / 100)));
        b = Math.max(0, Math.floor(b * (1 - percent / 100)));
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    // ═══════════════════════════════════════════════════════════
    //  PUBLIC
    // ═══════════════════════════════════════════════════════════
    return { init: init };
})();

document.addEventListener('DOMContentLoaded', function () {
    DashboardController.init();
});
