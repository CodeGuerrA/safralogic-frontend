/**
 * SafraLogic — Mock Backend Unificado
 * 
 * Simula um backend REST completo usando localStorage.
 * Centraliza TODOS os dados seed e operações CRUD.
 * 
 * Roteamento estilo REST:
 *   GET    /producers           → lista todos
 *   GET    /producers/:id       → busca por ID
 *   POST   /producers           → cria novo
 *   PUT    /producers/:id       → atualiza
 *   DELETE /producers/:id       → remove
 *   GET    /producers/:id/properties → lista propriedades do produtor
 *   ... (mesmo padrão para fields, visits, operations, cycles, diagnostics)
 */
var MockBackend = (function() {
    'use strict';

    var STORAGE_PREFIX = 'safraLogic_v4_';

    // ========== STORAGE HELPERS ==========

    function getStorage(key) {
        var raw = localStorage.getItem(STORAGE_PREFIX + key);
        return raw ? JSON.parse(raw) : null;
    }

    function setStorage(key, data) {
        localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data));
    }

    function generateId() {
        return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    }

    function getInitials(name) {
        var parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return parts[0].substring(0, 2).toUpperCase();
    }

    function getRandomAvatarColors() {
        var palettes = [
            { bg: '#DBEAFE', color: '#1D4ED8' },
            { bg: '#FCE7F3', color: '#9D174D' },
            { bg: '#DCFCE7', color: '#166534' },
            { bg: '#FEF3C7', color: '#92400E' },
            { bg: '#E0E7FF', color: '#3730A3' },
            { bg: '#FEE2E2', color: '#991B1B' }
        ];
        return palettes[Math.floor(Math.random() * palettes.length)];
    }

    // ========== SEED DATA ==========

    var SEED = {
        producers: [
            {
                id: '1', name: 'João Silva', initials: 'JS',
                avatarBg: '#DBEAFE', avatarColor: '#1D4ED8',
                doc: '123.456.789-00', email: 'joao.silva@email.com',
                phone: '(66) 99999-1234', location: 'Sorriso, MT'
            },
            {
                id: '2', name: 'Maria Almeida', initials: 'MA',
                avatarBg: '#FCE7F3', avatarColor: '#9D174D',
                doc: '987.654.321-11', email: 'maria.almeida@agro.com',
                phone: '(66) 98888-5678', location: 'Lucas do Rio Verde, MT'
            }
        ],

        properties: [
            { id: '1', producerId: '1', name: 'Fazenda Boa Esperança', city: 'Sorriso', region: 'Mato Grosso', iconBg: '#DCFCE7', iconColor: '#166534' },
            { id: '2', producerId: '1', name: 'Fazenda Santa Maria', city: 'Sorriso', region: 'Mato Grosso', iconBg: '#FEF3C7', iconColor: '#92400E' },
            { id: '3', producerId: '2', name: 'Fazenda Primavera', city: 'Lucas do Rio Verde', region: 'Mato Grosso', iconBg: '#DBEAFE', iconColor: '#1D4ED8' }
        ],

        fields: [
            { id: '1', propertyId: '1', name: 'TH-01 (Setor Norte)', area: '150', crop: 'Soja', soil: 'argiloso', iconBg: '#DBEAFE', iconColor: '#1D4ED8' },
            { id: '2', propertyId: '1', name: 'TH-02 (Baixada)', area: '85', crop: 'Milho Safrinha', soil: 'misto', iconBg: '#FEF3C7', iconColor: '#92400E' },
            { id: '3', propertyId: '2', name: 'TH-03 (Chapada)', area: '200', crop: 'Soja', soil: 'argiloso', iconBg: '#DCFCE7', iconColor: '#166534' }
        ],

        visits: [
            {
                id: 'v1', fieldId: '1', cycleId: 'current',
                title: 'Visita de Monitoramento', date: '2026-02-10',
                horaInicio: '08:30', horaFim: '10:15', diagnostico: 'good',
                atividades: 'Monitoramento de pragas, avaliação do estágio vegetativo, coleta fotográfica nas bordaduras do talhão.',
                diagnosticos: [{ id: 'p1', nome: 'Lagarta-do-Cartucho', tipo: 'praga', nivel: 'Leve' }],
                proximasEtapas: 'Agendar pulverização com Engeo Pleno na próxima semana. Reavaliar em 7 dias.'
            },
            {
                id: 'v2', fieldId: '1', cycleId: 'current',
                title: 'Visita Inicial — Pré-Plantio', date: '2026-01-25',
                horaInicio: '07:00', horaFim: '09:30', diagnostico: 'attention',
                atividades: 'Coleta de solo em 5 pontos para análise, avaliação visual do terreno, planejamento de calagem.',
                diagnosticos: [{ id: 'def3', nome: 'Deficiência de Potássio', tipo: 'deficiencia', nivel: 'Moderado' }],
                proximasEtapas: 'Agendar calagem para a primeira semana de fevereiro. Iniciar plantio após 15 dias.'
            },
            {
                id: 'v3', fieldId: '1', cycleId: '2025-milho',
                title: 'Avaliação Pré-Colheita', date: '2025-07-10',
                horaInicio: '09:00', horaFim: '11:00', diagnostico: 'excellent',
                atividades: 'Vistoria final para liberação de colheita. Grãos com umidade próxima a 14%.',
                diagnosticos: [],
                proximasEtapas: 'Iniciar colheita em 5 dias.'
            },
            {
                id: 'v4', fieldId: '1', cycleId: '2025-milho',
                title: 'Monitoramento de Doenças', date: '2025-04-15',
                horaInicio: '14:00', horaFim: '15:30', diagnostico: 'good',
                atividades: 'Verificação de incidência de ferrugem polissora. Nível baixo controlado.',
                diagnosticos: [{ id: 'd1', nome: 'Ferrugem Polissora', tipo: 'doenca', nivel: 'Leve' }],
                proximasEtapas: 'Manter monitoramento semanal.'
            },
            {
                id: 'v5', fieldId: '1', cycleId: '2024-soja',
                title: 'Visita de Emergência (Seca)', date: '2024-12-20',
                horaInicio: '10:00', horaFim: '11:30', diagnostico: 'critical',
                atividades: 'Avaliação de estresse hídrico severo. Plantas com abortamento de vagens.',
                diagnosticos: [{ id: 'def1', nome: 'Estresse Hídrico', tipo: 'deficiencia', nivel: 'Severo' }],
                proximasEtapas: 'Aguardar previsão de chuva. Avaliar necessidade de replantio parcial.'
            }
        ],

        operations: [
            {
                id: 'op1', fieldId: '1', cycleId: 'current',
                tipo: 'Adubação Foliar', date: '2026-02-12', hora: '10:00',
                produto: 'Cobre + Manganês', dosagem: '0.5 L/ha', area: '150',
                equipamento: 'Uniport 3030', operador: 'João Silva',
                visitaVinculada: ''
            },
            {
                id: 'op2', fieldId: '1', cycleId: 'current',
                tipo: 'Pulverização', date: '2026-02-08', hora: '14:30',
                produto: 'Engeo Pleno', dosagem: '200 mL/ha', area: '150',
                equipamento: 'Pulverizador Jacto Uniport 3030', operador: 'Carlos Operador',
                visitaVinculada: '1'
            },
            {
                id: 'op_future_1', fieldId: '1', cycleId: 'current',
                tipo: 'Colheita', date: '2026-02-28', hora: '08:00',
                produto: 'Soja', dosagem: '', area: '150',
                estimativa: '65 sc/ha', umidade: '14.5', destino: 'Silo 01',
                equipamento: 'Colhedora John Deere S700', operador: 'Equipe A',
                visitaVinculada: ''
            },
            {
                id: 'op_future_harvest_example', fieldId: '1', cycleId: 'current',
                tipo: 'Colheita', date: '2026-02-20', hora: '09:00',
                produto: 'Soja TMG 7062', dosagem: '', area: '150',
                estimativa: '70 sc/ha', umidade: '14.0', destino: 'Cooperativa',
                equipamento: 'New Holland CR 8.90', operador: 'Carlos Silva',
                visitaVinculada: ''
            },
            {
                id: 'op_future_2', fieldId: '2', cycleId: 'current',
                tipo: 'Aplicação Fungicida', date: '2026-02-20', hora: '09:00',
                produto: 'Fox Xpro', dosagem: '0.4 L/ha', area: '85',
                equipamento: 'Uniport 3030', operador: 'João Silva',
                visitaVinculada: ''
            },
            {
                id: 'op_auto_1', fieldId: '1', cycleId: 'current',
                tipo: 'Pulverização (Engeo Pleno)', date: '2026-02-17', hora: '08:00',
                produto: 'Engeo Pleno', dosagem: '-', area: '150',
                equipamento: 'Pulverizador', operador: 'Agendado',
                visitaVinculada: 'v1'
            },
            {
                id: 'op_auto_2', fieldId: '1', cycleId: 'current',
                tipo: 'Calagem', date: '2026-02-05', hora: '07:00',
                produto: 'Calcário Dolomítico', dosagem: '2.5 ton/ha', area: '150',
                equipamento: 'Distribuidor', operador: 'Agendado',
                visitaVinculada: 'v2'
            },
            {
                id: 'op3', fieldId: '1', cycleId: 'current',
                tipo: 'Plantio', date: '2026-02-01', hora: '06:00',
                produto: 'Soja TMG 2381 IPRO', dosagem: '14 sem/m', area: '150',
                equipamento: 'Plantadeira John Deere 2130', operador: 'José Plantador',
                visitaVinculada: '2'
            },
            {
                id: 'op4', fieldId: '1', cycleId: 'current',
                tipo: 'Adubação', date: '2026-01-28', hora: '07:30',
                produto: 'NPK 04-14-08', dosagem: '350 kg/ha', area: '150',
                equipamento: 'Distribuidor Stara Tornado 1500', operador: 'Carlos Operador',
                visitaVinculada: ''
            },
            {
                id: 'op5', fieldId: '1', cycleId: '2025-milho',
                tipo: 'Colheita', date: '2025-07-15', hora: '08:00',
                produto: 'Milho Safrinha', dosagem: '-', area: '150',
                equipamento: 'Colhedora John Deere S700', operador: 'Equipe A',
                visitaVinculada: ''
            },
            {
                id: 'op6', fieldId: '1', cycleId: '2025-milho',
                tipo: 'Adubação de Cobertura', date: '2025-03-20', hora: '07:00',
                produto: 'Ureia', dosagem: '200 kg/ha', area: '150',
                equipamento: 'Distribuidor Stara', operador: 'Carlos Operador',
                visitaVinculada: ''
            },
            {
                id: 'op7', fieldId: '1', cycleId: '2024-soja',
                tipo: 'Colheita', date: '2025-02-15', hora: '07:30',
                produto: 'Soja Intacta', dosagem: '-', area: '150',
                equipamento: 'Colhedora Case IH 8250', operador: 'Equipe B',
                visitaVinculada: ''
            }
        ],

        cycles: [
            {
                id: 'current', fieldId: '1', name: 'Safra 2025/26 — Soja',
                culture: 'Soja', startDate: '2025-10-01', endDate: null,
                status: 'active', yield: null
            },
            {
                id: '2025-milho', fieldId: '1', name: 'Safra 2025 — Milho Safrinha',
                culture: 'Milho', startDate: '2025-02-25', endDate: '2025-07-15',
                status: 'completed', yield: '110 sc/ha'
            },
            {
                id: '2024-soja', fieldId: '1', name: 'Safra 2024/25 — Soja',
                culture: 'Soja', startDate: '2024-10-10', endDate: '2025-02-15',
                status: 'completed', yield: '68 sc/ha'
            }
        ],

        diagnostics: [
            { id: 'p1', nome: 'Lagarta-do-Cartucho', tipo: 'praga' },
            { id: 'p2', nome: 'Lagarta-da-Soja', tipo: 'praga' },
            { id: 'p3', nome: 'Lagarta-Falsa-Medideira', tipo: 'praga' },
            { id: 'p4', nome: 'Percevejo-Marrom', tipo: 'praga' },
            { id: 'p5', nome: 'Percevejo-Verde', tipo: 'praga' },
            { id: 'p6', nome: 'Mosca-Branca', tipo: 'praga' },
            { id: 'p7', nome: 'Cigarrinha-do-Milho', tipo: 'praga' },
            { id: 'p8', nome: 'Ácaro-Rajado', tipo: 'praga' },
            { id: 'p9', nome: 'Vaquinha', tipo: 'praga' },
            { id: 'p10', nome: 'Pulgão', tipo: 'praga' },
            { id: 'p11', nome: 'Broca-do-Café', tipo: 'praga' },
            { id: 'p12', nome: 'Broca-do-Tomate', tipo: 'praga' },
            { id: 'p13', nome: 'Tripes', tipo: 'praga' },
            { id: 'd1', nome: 'Ferrugem Asiática', tipo: 'doenca' },
            { id: 'd2', nome: 'Cercosporiose', tipo: 'doenca' },
            { id: 'd3', nome: 'Oídio', tipo: 'doenca' },
            { id: 'd4', nome: 'Mofo-Branco', tipo: 'doenca' },
            { id: 'd5', nome: 'Antracnose', tipo: 'doenca' },
            { id: 'd6', nome: 'Mancha-Alvo', tipo: 'doenca' },
            { id: 'd7', nome: 'Mancha-Parda', tipo: 'doenca' },
            { id: 'd8', nome: 'Podridão-Radicular', tipo: 'doenca' },
            { id: 'd9', nome: 'Nematoide', tipo: 'doenca' },
            { id: 'd10', nome: 'Crestamento Bacteriano', tipo: 'doenca' },
            { id: 'def1', nome: 'Deficiência de Nitrogênio', tipo: 'deficiencia' },
            { id: 'def2', nome: 'Deficiência de Fósforo', tipo: 'deficiencia' },
            { id: 'def3', nome: 'Deficiência de Potássio', tipo: 'deficiencia' },
            { id: 'def4', nome: 'Deficiência de Manganês', tipo: 'deficiencia' },
            { id: 'def5', nome: 'Deficiência de Zinco', tipo: 'deficiencia' },
            { id: 'def6', nome: 'Deficiência de Magnésio', tipo: 'deficiencia' },
            { id: 'def5', nome: 'Deficiência de Zinco', tipo: 'deficiencia' },
            { id: 'def6', nome: 'Deficiência de Magnésio', tipo: 'deficiencia' },
            { id: 'def7', nome: 'Deficiência de Enxofre', tipo: 'deficiencia' }
        ],

        soil_analyses: [
            {
                id: 'sa1', fieldId: '1', date: '2025-09-15', lab: 'Laboratório Central',
                sampleId: 'AMO-2025-001', culture: 'Soja', depth: '0-20', pdfFileName: 'analise-solo-set2025.pdf',
                phWater: '5.5', phCaCl2: '4.9', al: '0.0', hAl: '4.0',
                ca: '3.5', mg: '1.2', k: '98.0', p: '12.0', s: '8.5', na: '0.0',
                pExtrator: 'mehlich1', pRem: '8.5', microExtrator: 'dtpa', boroExtrator: 'aguaQuente',
                sb: '4.95', ctc: '9.0', ctcEfetiva: '5.0', v: '55', m: '0', pst: '0',
                mo: '3.2', b: '0.30', cu: '0.8', fe: '35.0', mn: '12.0', zn: '2.5',
                areia: '25', silte: '15', argila: '60', classeTextural: 'Muito Argiloso', condutividadeEletrica: '0.5'
            },
            {
                id: 'sa2', fieldId: '1', date: '2025-03-20', lab: 'AgroLab Cuiabá',
                sampleId: 'AMO-2025-002', culture: 'Soja', depth: '0-20', pdfFileName: 'analise-solo-mar2025.pdf',
                phWater: '4.8', phCaCl2: '4.2', al: '0.3', hAl: '5.5',
                ca: '1.8', mg: '0.6', k: '70.0', p: '6.5', s: '5.0', na: '0.0',
                pExtrator: 'mehlich1', pRem: '7.0', microExtrator: 'dtpa', boroExtrator: 'aguaQuente',
                sb: '2.58', ctc: '8.1', ctcEfetiva: '2.9', v: '32', m: '10', pst: '0',
                mo: '2.8', b: '0.20', cu: '0.5', fe: '42.0', mn: '8.0', zn: '1.2',
                areia: '25', silte: '15', argila: '60', classeTextural: 'Muito Argiloso', condutividadeEletrica: '0.4'
            }
        ],

        reports: [
            {
                id: 'r1',
                type: 'visit',
                fieldId: '1',
                propertyId: '1',
                producerId: '1',
                cycleId: 'current',
                periodStart: '2026-02-01',
                periodEnd: '2026-02-15',
                generatedBy: 'Ricardo Silva',
                createdAt: '2026-02-15T14:20:00.000Z',
                fileName: 'relatorio-visit-th-01-20260215.pdf',
                fileData: '',
                summary: { visits: 2, operations: 1 }
            }
        ],

        report_sends: [
            {
                id: 'rs1',
                reportId: 'r1',
                reportType: 'visit',
                fieldId: '1',
                propertyId: '1',
                cycleId: 'current',
                recipient: '(66) 99999-1234',
                channel: 'whatsapp',
                status: 'enviado',
                message: 'Segue o relatório técnico.',
                subject: 'Relatório de Visita Técnica - TH-01',
                sentBy: 'Ricardo Silva',
                sentAt: '2026-02-15T14:30:00.000Z'
            }
        ],

        auth_users: [
            {
                id: 'u_admin',
                username: 'admin',
                password: 'Admin@123',
                mustChangePassword: false,
                name: 'Administrador SafraLogic',
                email: 'admin@safralogic.com',
                role: 'DEV'
            },
            {
                id: 'u_ricardo',
                username: 'ricardo',
                password: 'Temp@123',
                mustChangePassword: true,
                name: 'Ricardo Silva',
                email: 'ricardo.silva@safralogic.com',
                role: 'AGRONOMO'
            }
        ]
    };

    // ========== INICIALIZAÇÃO ==========

    function initStorage() {
        var keys = Object.keys(SEED);
        for (var i = 0; i < keys.length; i++) {
            var existing = getStorage(keys[i]);
            // Reseed apenas se não existir no localStorage
            if (!existing) {
                setStorage(keys[i], SEED[keys[i]]);
            }
        }
    }

    initStorage();

    // ========== CRUD GENÉRICO ==========

    function findAll(collection) {
        return getStorage(collection) || [];
    }

    function findById(collection, id) {
        var all = findAll(collection);
        var item = null;
        for (var i = 0; i < all.length; i++) {
            if (all[i].id === id) { item = all[i]; break; }
        }
        if (!item) throw new Error('Item não encontrado em ' + collection + ': ' + id);
        return item;
    }

    function findByParent(collection, parentKey, parentId) {
        var all = findAll(collection);
        var results = [];
        for (var i = 0; i < all.length; i++) {
            if (all[i][parentKey] === parentId) results.push(all[i]);
        }
        return results;
    }

    function create(collection, data) {
        var all = findAll(collection);
        data.id = generateId();
        all.push(data);
        setStorage(collection, all);
        return data;
    }

    function update(collection, id, data) {
        var all = findAll(collection);
        var idx = -1;
        for (var i = 0; i < all.length; i++) {
            if (all[i].id === id) { idx = i; break; }
        }
        if (idx === -1) throw new Error('Item não encontrado para atualizar: ' + id);
        Object.assign(all[idx], data);
        setStorage(collection, all);
        return all[idx];
    }

    function remove(collection, id) {
        var all = findAll(collection);
        var filtered = [];
        for (var i = 0; i < all.length; i++) {
            if (all[i].id !== id) filtered.push(all[i]);
        }
        setStorage(collection, filtered);
        return { deleted: true, id: id };
    }

    function getKnownRecoveryEmails() {
        var emailsMap = {};
        var producers = findAll('producers');
        for (var i = 0; i < producers.length; i++) {
            var email = (producers[i].email || '').toLowerCase().trim();
            if (email) emailsMap[email] = true;
        }
        // Contas institucionais usadas em homologacao/desenvolvimento
        emailsMap['admin@safralogic.com'] = true;
        emailsMap['ricardo.silva@safralogic.com'] = true;
        return emailsMap;
    }

    /**
     * Gera um token no formato base64 que simula um JWT para que o TokenService 
     * consiga extrair as informações do usuário logado (name, role, username).
     */
    function generateFakeJWT(user) {
        var header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
        var payload = btoa(JSON.stringify({
            sub: user.id || 'u_dev',
            preferred_username: user.username,
            name: user.name,
            email: user.email,
            realm_access: { roles: [user.role || 'USER'] },
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (60 * 60) // 1 hora
        })).replace(/=/g, ''); // Removendo padding do base64 para o decoder não quebrar
        
        return "fake_header." + payload + ".fake_signature";
    }

    function handleLogin(payload) {
        var username = (payload && payload.username ? payload.username : '').toLowerCase().trim();
        var password = payload && payload.password ? payload.password : '';

        if (!username || !password) {
            var inputErr = new Error('Usuário e senha são obrigatórios.');
            inputErr.status = 400;
            throw inputErr;
        }

        var users = findAll('auth_users');
        var user = null;
        for (var i = 0; i < users.length; i++) {
            if (users[i].username.toLowerCase() === username) {
                user = users[i];
                break;
            }
        }

        if (!user || user.password !== password) {
            var authErr = new Error('Usuário ou senha incorretos.');
            authErr.status = 401;
            throw authErr;
        }

        // Se o usuário precisa trocar de senha (ex: primeira vez logando)
        if (user.mustChangePassword) {
            return {
                isPasswordChangeRequired: true,
                userId: user.id
            };
        }

        return {
            accessToken: generateFakeJWT(user),
            refreshToken: 'fake_refresh_token_' + Date.now(),
            expiresIn: 3600,
            tokenType: 'Bearer'
        };
    }

    function handleForgotPassword(payload) {
        var email = (payload && payload.email ? payload.email : '').toLowerCase().trim();
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!email || !emailRegex.test(email)) {
            var invalid = new Error('E-mail inválido.');
            invalid.status = 400;
            throw invalid;
        }

        var knownEmails = getKnownRecoveryEmails();
        if (!knownEmails[email]) {
            var notFound = new Error('E-mail não cadastrado.');
            notFound.status = 404;
            throw notFound;
        }

        return {
            success: true,
            message: 'Se o e-mail estiver cadastrado, você receberá as instruções.'
        };
    }

    // ========== ROTEADOR REST ==========

    /**
     * Parseia endpoint REST e extrai segmentos
     * Ex: '/producers/1/properties' → ['producers', '1', 'properties']
     */
    function parseEndpoint(endpoint) {
        var parts = endpoint.replace(/^\//, '').split('/');
        return parts;
    }

    /**
     * Handler principal — roteia método+endpoint para a operação CRUD correta
     */
    function handle(method, endpoint, data) {
        var parts = parseEndpoint(endpoint);
        var resource = parts[0];
        var id = parts.length > 1 ? parts[1] : null;
        var subResource = parts.length > 2 ? parts[2] : null;
        var subId = parts.length > 3 ? parts[3] : null;

        // Endpoint dedicado de autenticacao
        if (resource === 'auth') {
            if (id === 'login') {
                if (method !== 'POST') {
                    var methodErr = new Error('Método não suportado para /auth/login');
                    methodErr.status = 405;
                    throw methodErr;
                }
                return handleLogin(data || {});
            }
            if (id === 'forgot-password') {
                if (method !== 'POST') {
                    var methodErr = new Error('Método não suportado para /auth/forgot-password');
                    methodErr.status = 405;
                    throw methodErr;
                }
                return handleForgotPassword(data || {});
            }
        }

        // ===== Rotas aninhadas: /resource/:id/subResource =====
        if (subResource) {
            return handleNested(method, resource, id, subResource, subId, data);
        }

        // ===== Rotas simples: /resource ou /resource/:id =====
        switch (method) {
            case 'GET':
                if (id) return handleGetById(resource, id);
                return handleGetAll(resource);

            case 'POST':
                return handleCreate(resource, data);

            case 'PUT':
                if (!id) throw new Error('PUT requer ID');
                return handleUpdate(resource, id, data);

            case 'DELETE':
                if (!id) throw new Error('DELETE requer ID');
                return handleDelete(resource, id);

            default:
                throw new Error('Método não suportado: ' + method);
        }
    }

    // ========== HANDLERS POR RECURSO ==========

    function handleGetAll(resource) {
        return findAll(resource);
    }

    function handleGetById(resource, id) {
        return findById(resource, id);
    }

    function handleCreate(resource, data) {
        // Enriquecimento automático por tipo
        if (resource === 'producers') {
            var colors = getRandomAvatarColors();
            data.initials = getInitials(data.name || '');
            data.avatarBg = data.avatarBg || colors.bg;
            data.avatarColor = data.avatarColor || colors.color;
            data.doc = data.doc || '';
            data.email = data.email || '';
            data.phone = data.phone || '';
            data.location = data.location || '';
        }

        if (resource === 'properties') {
            var propColors = getRandomAvatarColors();
            data.iconBg = data.iconBg || propColors.bg;
            data.iconColor = data.iconColor || propColors.color;
            data.city = data.city || '';
            data.region = data.region || '';
        }

        if (resource === 'fields') {
            var fieldColors = getRandomAvatarColors();
            data.iconBg = data.iconBg || fieldColors.bg;
            data.iconColor = data.iconColor || fieldColors.color;
            data.area = data.area || '';
            data.crop = data.crop || '';
            data.soil = data.soil || '';
        }

        if (resource === 'visits') {
            data.diagnosticos = data.diagnosticos || [];
            data.fotos = data.fotos || [];
        }

        if (resource === 'cycles') {
            data.status = data.status || 'active';
            data.endDate = data.endDate || null;
            data.yield = data.yield || null;
        }

        if (resource === 'operations') {
            data.status = data.status || 'pending';
        }

        if (resource === 'soil_analyses') {
            data.createdAt = data.createdAt || new Date().toISOString();
        }

        if (resource === 'reports') {
            data.createdAt = data.createdAt || new Date().toISOString();
            data.generatedBy = data.generatedBy || 'Ricardo Silva';
            data.fileName = data.fileName || ('relatorio-' + Date.now() + '.pdf');
            data.fileData = data.fileData || '';
            data.summary = data.summary || {};
        }

        if (resource === 'report_sends') {
            data.sentAt = data.sentAt || new Date().toISOString();
            data.status = data.status || 'enviado';
            data.channel = data.channel || 'whatsapp';
            data.recipient = data.recipient || '';
        }

        return create(resource, data);
    }

    function handleUpdate(resource, id, data) {
        // Re-calcula initials se nome mudou
        if (resource === 'producers' && data.name) {
            data.initials = getInitials(data.name);
        }
        return update(resource, id, data);
    }

    function handleDelete(resource, id) {
        // Cascade: ao deletar produtor, remove propriedades (e cascata)
        if (resource === 'producers') {
            var props = findByParent('properties', 'producerId', id);
            for (var i = 0; i < props.length; i++) {
                handleDelete('properties', props[i].id);
            }
        }

        // Cascade: ao deletar propriedade, remove talhões
        if (resource === 'properties') {
            var fields = findByParent('fields', 'propertyId', id);
            for (var j = 0; j < fields.length; j++) {
                handleDelete('fields', fields[j].id);
            }
        }

        // Cascade: ao deletar talhão, remove visitas, operações, ciclos
        if (resource === 'fields') {
            var visits = findByParent('visits', 'fieldId', id);
            for (var k = 0; k < visits.length; k++) remove('visits', visits[k].id);
            var ops = findByParent('operations', 'fieldId', id);
            for (var l = 0; l < ops.length; l++) remove('operations', ops[l].id);
            var cycles = findByParent('cycles', 'fieldId', id);
            for (var m = 0; m < cycles.length; m++) remove('cycles', cycles[m].id);
            var reports = findByParent('reports', 'fieldId', id);
            for (var n = 0; n < reports.length; n++) handleDelete('reports', reports[n].id);
        }

        // Cascade: ao deletar relatorio, remove historico de envio
        if (resource === 'reports') {
            var sends = findByParent('report_sends', 'reportId', id);
            for (var o = 0; o < sends.length; o++) remove('report_sends', sends[o].id);
        }

        return remove(resource, id);
    }

    // ========== ROTAS ANINHADAS ==========

    function handleNested(method, parentResource, parentId, childResource, childId, data) {
        // Mapeia parentResource -> parentKey no childResource
        var parentKeys = {
            producers: 'producerId',
            properties: 'propertyId',
            fields: 'fieldId',
            reports: 'reportId'
        };

        var parentKey = parentKeys[parentResource];
        if (!parentKey) throw new Error('Rota aninhada não suportada: ' + parentResource + '/' + childResource);

        switch (method) {
            case 'GET':
                if (childId) return findById(childResource, childId);
                return findByParent(childResource, parentKey, parentId);

            case 'POST':
                data[parentKey] = parentId;
                return handleCreate(childResource, data);

            case 'PUT':
                if (!childId) throw new Error('PUT aninhado requer ID do filho');
                return handleUpdate(childResource, childId, data);

            case 'DELETE':
                if (!childId) throw new Error('DELETE aninhado requer ID do filho');
                return handleDelete(childResource, childId);

            default:
                throw new Error('Método não suportado em rota aninhada: ' + method);
        }
    }

    // ========== API PÚBLICA ==========

    return {
        handle: handle,

        /**
         * Reseta todos os dados para o seed original (útil para testes)
         */
        reset: function() {
            var keys = Object.keys(SEED);
            for (var i = 0; i < keys.length; i++) {
                setStorage(keys[i], SEED[keys[i]]);
            }
        },

        /**
         * Acesso direto para cenários especiais (evitar sempre que possível)
         */
        _getStorage: getStorage,
        _setStorage: setStorage,
        _generateId: generateId,
        _getInitials: getInitials,
        _getRandomAvatarColors: getRandomAvatarColors
    };

})();

window.MockBackend = MockBackend;
