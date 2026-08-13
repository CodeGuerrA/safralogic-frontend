# SafraLogic Frontend — Padrões e Convenções (Standards)

Este documento centraliza as regras e padrões de arquitetura (JS e CSS) a serem seguidas em **toda** a base de código do frontend para manter a consistência, previsibilidade e escalabilidade do projeto.

---

## 1. Padrões JavaScript (Services e Módulos)

A camada de serviços (`js/services/modules/`) e infraestrutura (`api-client`, `token-service`, `auth-service`, `notification-system`, etc.) segue rigorosamente o padrão modular baseado em IIFE e ES5 (com adaptações modernas quando estritamente necessário em promises).

### 1.1 Declaração do Módulo e Exportação
Todo módulo deve ser declarado usando `var` (nunca `const` ou `let`) para manter compatibilidade global de sobrescrita caso necessário. O escopo interno é protegido por uma **IIFE** (Immediately Invoked Function Expression) em _strict mode_. A exportação **deve sempre** ocorrer no final do arquivo, associando ao objeto `window`.

**Exemplo Correto:**
```javascript
/**
 * SafraLogic — NomeDoServico
 * Descrição do serviço com acentuação correta.
 */
var NomeDoServico = (function() {
    'use strict';

    // Variáveis e constantes privadas SEMPRE usam `var`
    var RESOURCE = '/endpoint';
    var internalCache = null;

    // Métodos internos usam function declaration
    function clearCache() {
        internalCache = null;
    }

    return {
        /** Busca dados por ID */
        getById: function(id) {
            return ApiClient.get(RESOURCE + '/' + id);
        }
    };
})();

// Exportação explícita
window.NomeDoServico = NomeDoServico;
```

### 1.2 Uso de `var` x `let` x `const`
- **Módulos, Serviços e Infraestrutura:** **SEMPRE USAR `var`**. Não utilizar `let` ou `const` nem mesmo para escopo interno dentro dessas camadas. Exceção só para importações ou libs de terceiros.
- **Páginas e Views (`js/pages/`):** O uso de `var` também é o padrão preferencial. Entretanto, devido à complexidade de manipulação de DOM e concorrência, o fluxo de Controle em Views (`async`/`await`, etc) é permitido sem restrições exageradas.

### 1.3 Arrow Functions e Callbacks
Em arquivos de módulo/serviço, **evite** o uso de Arrow Functions (`() => {}`). Prefira `function() {}` em callbacks (como `.then()` ou `setTimeout()`) para manter a homogeneidade visual com a declaração do módulo, exceto quando o escopo do `this` (léxico) for absolutamente necessário.

**Exemplo Correto:**
```javascript
// CORRETO:
return ApiClient.get('/endpoint').then(function(dados) {
    var processado = dados; // Usar var internamente
    return processado;
});

// INCORRETO (em services/modules):
return ApiClient.get('/endpoint').then(dados => {
    const processado = dados; // const e arrow
    return processado;
});
```

### 1.4 JSDoc e Nomenclatura
- **Cabeçalho:** O arquivo sempre deve ter o JSDoc: `/** SafraLogic — NomeModulo \n * Descrição. */`
- **Métodos Expostos:** Todos devem ter um comentário breve na linha imediatamente acima: `/** Cria um novo registro */`
- O nome de Classes/Serviços (singleton) usa `PascalCase` (Ex: `FarmService`).
- Variáveis comuns, funções e métodos expostos usam `camelCase` (Ex: `getById()`, `farmData`).

### 1.5 Integração com API, Data Mappers e Paginação Spring
Devido à evolução da API para Spring Boot, existem padrões estritos de consumo de dados:

1. **Paginação Spring Boot:** Endpoints que retornam listas (ex: `GET /fields`, `GET /farms`) usam paginação do Spring (`Page<T>`). O array de resultados reais fica dentro de `res.content`. Todos os métodos `.getAll()` ou equivalentes devem fazer o fallback seguro: `var list = res.content || res;` para suportar tanto mock direto quanto API real.
2. **Data Mappers Locais e Conferência de DTOs:** Como as chaves de objetos no backend frequentemente divergem da UI (ex: `farmId` vs `propertyId`, `whatsapp` vs `phone`), os Services devem **SEMPRE** conferir os `Response` e `Request DTOs` do backend (Spring Boot) antes de montar os pacotes. Encapsule uma função interna (ex: `mapField(backendField)`) responsável por traduzir os DTOs do backend e criar "aliases" (ex: definir tanto `.whatsapp` quanto `.phone` a partir do mesmo valor) sem quebrar as views. O fluxo reverso (`create` e `update`) também deve tratar e garantir o envio das chaves exatas esperadas pelo backend. Nunca faça mapping no controller/view da página.
3. **Relacionamentos e "Over-fetching":** O backend é puramente REST e não retorna objetos aninhados (ex: `Producer` inteiro dentro do `Field`). Para preencher a UI com relacionamentos (ex: listar o Nome da Fazenda na tela de Talhões), o Frontend deve:
   - Carregar os recursos independentes em paralelo via `Promise.all([ServiceA.getAll(), ServiceB.getAll()])`.
   - Montar "Dicionários / Mapas" (ex: `farmsMap[f.propertyId] = farm`) na View e fazer o join do lado do cliente no momento do render.

---

## 2. Padrões CSS e Estilização

A aplicação não utiliza frameworks de componentes inteiros visuais pesados. Confia-se fortemente em manipulação de DOM via JS e num CSS "Flat / Glassmorphism Vanilla" limpo, aliado de grids/flexbox nativos e classes utilitárias baseadas na teoria de Atomic Design / Utility-First.

### 2.1 CSS Variables / Custom Properties
O design system baseia-se centralmente nas variáveis declaradas no `:root` do `css/base.css`. Variáveis de cor nunca devem ser "hardcoded" (em código bruto `#HEX`) dentro de seletores soltos. Use as variáveis CSS predefinidas:

```css
/* INCORRETO */
.header { background-color: #3B82F6; }

/* CORRETO */
.header { background-color: var(--color-primary); }
```

### 2.2 Organização do Arquivo (`base.css` vs Específicos)
- **`css/base.css`**: Contém `:root`, reset global (body, html, typography, flat shadows fix), configurações estritas dos inputs (`.form-control`) globais, `.btn` e animações base (`@keyframes`).
- **`css/[page].css`** (ex: `dashboard.css`, `login.css`): Estilos específicos referentes unicamente ao layout daquela visualização, ou sobreposições pontuais.
- **Separação Interna:** Use blocos grandes de comentários em português detalhando a sessão. Exemplo: `/* ========================================= */ /* CALENDÁRIO DE AGENDAMENTO */ /* ========================================= */`.

### 2.3 Estética e Efeitos (Design Guide)
1. **Flat / Minimalismo Forçado**: Sombras padrão do bootstrap ou elementos "saltados" foram extirpados em `base.css` (ex: `box-shadow: none !important`). 
2. **Glassmorphism Reduzido**: Componentes como `top-header` usam o mix leve de transparência + blur nativo via `backdrop-filter: blur(12px)`.
3. **Animações e Micro-Interações**: Sempre referencie animacoes para transição como `.animate-fade-in` e `.animate-slide-up`. Transições padrão de cor usam a declaração contínua (ex: `transition: all 0.2s ease`).

### 2.4 Padrão de Nomes de Classes CSS
Use BEM leve ou semantica simples (`.card-header-flex`, `.diagnostic-chip`, `.stat-value`). Kebab-case (`letras-minusculas-com-tracos`) é **obrigatório** em qualquer nova estrutura criada. Sem exceções para camelCase no CSS.

---

*Estes padrões são vitais para a longevidade do projeto SafraLogic.*
