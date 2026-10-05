# Relatório de responsividade e acessibilidade (UI-02)

Gerado em 2026-10-05 sobre o commit `7309be7`, modo demo, Chromium.
Checagens: rolagem horizontal da página, elemento interativo fora da tela ou cortado, elementos interativos sobrepostos, e elemento fixo (botão do assistente) cobrindo controle mesmo no fim da rolagem.
Legenda: ✓ sem falha · ✗ N falhas · ⏸ falha conhecida (test.fixme) · ⚠ a tela não abriu

| Tela | 320 | 360 | 375 | 390 | 414 | 768 | 1024 | 1280 | 1440 |
|---|---|---|---|---|---|---|---|---|---|
| login | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| recuperar-senha | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| redefinir-senha | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| definir-senha | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| dashboard | ✗ 1 | ✗ 1 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| produtores | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 |
| produtor-detalhe | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| fazendas | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 |
| fazenda-detalhe | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| talhoes | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ 1 | ✓ | ✓ |
| talhao-detalhe | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| calculadora | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| historico-calculos | ✗ 1 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| revisar-laudo | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| biblioteca | ✗ 1 | ✗ 1 | ✗ 1 | ✗ 1 | ✓ | ✓ | ✗ 1 | ✗ 1 | ✓ |
| relatorios | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ 2 | ✗ 1 | ✓ |
| perfil | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| configuracoes | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

## Detalhes por tela

### login (`/login`)

- **390px**: sem falha. [print](prints/login-390.jpg)
- **1440px**: sem falha. [print](prints/login-1440.jpg)

### recuperar-senha (`/recuperar-senha`)

- **390px**: sem falha. [print](prints/recuperar-senha-390.jpg)
- **1440px**: sem falha. [print](prints/recuperar-senha-1440.jpg)

### redefinir-senha (`/redefinir-senha`)

- **390px**: sem falha. [print](prints/redefinir-senha-390.jpg)
- **1440px**: sem falha. [print](prints/redefinir-senha-1440.jpg)

### definir-senha (`/definir-senha`)

- **390px**: sem falha. [print](prints/definir-senha-390.jpg)
- **1440px**: sem falha. [print](prints/definir-senha-1440.jpg)

### dashboard (`/dashboard`)

- **320px**: [print](prints/dashboard-320.jpg)
  - ✗ rolagem-horizontal: área de conteúdo com 370px numa área de 320px
- **360px**: [print](prints/dashboard-360.jpg)
  - ✗ rolagem-horizontal: área de conteúdo com 370px numa área de 360px
- **390px**: sem falha. [print](prints/dashboard-390.jpg)
- **1440px**: sem falha. [print](prints/dashboard-1440.jpg)

### produtores (`/produtores`)

- **320px**: [print](prints/produtores-320.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×34px)
  - aviso, rolagem interna: <div> "ProdutorWhatsAppE-mailFazendasJMJoão Bat" rola 406px na horizontal
- **360px**: [print](prints/produtores-360.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "ProdutorWhatsAppE-mailFazendasJMJoão Bat" rola 366px na horizontal
- **375px**: [print](prints/produtores-375.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "ProdutorWhatsAppE-mailFazendasJMJoão Bat" rola 351px na horizontal
- **390px**: [print](prints/produtores-390.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "ProdutorWhatsAppE-mailFazendasJMJoão Bat" rola 336px na horizontal
- **414px**: [print](prints/produtores-414.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "ProdutorWhatsAppE-mailFazendasJMJoão Bat" rola 312px na horizontal
- **768px**: [print](prints/produtores-768.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
- **1024px**: [print](prints/produtores-1024.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×33px)
- **1280px**: [print](prints/produtores-1280.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×33px)
- **1440px**: [print](prints/produtores-1440.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×33px)

### produtor-detalhe (`/produtores/1`)

- **320px**:
  - aviso, rolagem interna: <div> "FazendaCidade / UFTalhõesFVFazenda Boa V" rola 38px na horizontal
- **390px**: sem falha. [print](prints/produtor-detalhe-390.jpg)
- **1440px**: sem falha. [print](prints/produtor-detalhe-1440.jpg)

### fazendas (`/fazendas`)

- **320px**: [print](prints/fazendas-320.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×34px)
  - aviso, rolagem interna: <div> "FazendaProdutorCidade / UFTalhõesÁrea to" rola 344px na horizontal
- **360px**: [print](prints/fazendas-360.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "FazendaProdutorCidade / UFTalhõesÁrea to" rola 304px na horizontal
- **375px**: [print](prints/fazendas-375.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "FazendaProdutorCidade / UFTalhõesÁrea to" rola 289px na horizontal
- **390px**: [print](prints/fazendas-390.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "FazendaProdutorCidade / UFTalhõesÁrea to" rola 274px na horizontal
- **414px**: [print](prints/fazendas-414.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×36px)
  - aviso, rolagem interna: <div> "FazendaProdutorCidade / UFTalhõesÁrea to" rola 250px na horizontal
- **768px**: [print](prints/fazendas-768.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×16px)
- **1024px**: [print](prints/fazendas-1024.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×33px)
- **1280px**: [print](prints/fazendas-1280.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×33px)
- **1440px**: [print](prints/fazendas-1440.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Próxima" (56×33px)

### fazenda-detalhe (`/fazendas/10`)

- **390px**: sem falha. [print](prints/fazenda-detalhe-390.jpg)
- **1440px**: sem falha. [print](prints/fazenda-detalhe-1440.jpg)

### talhoes (`/talhoes`)

- **320px**:
  - aviso, rolagem interna: <div> "TalhãoFazendaProdutorÁreaCultura atualSo" rola 402px na horizontal
- **360px**:
  - aviso, rolagem interna: <div> "TalhãoFazendaProdutorÁreaCultura atualSo" rola 362px na horizontal
- **375px**:
  - aviso, rolagem interna: <div> "TalhãoFazendaProdutorÁreaCultura atualSo" rola 347px na horizontal
- **390px**: [print](prints/talhoes-390.jpg)
  - aviso, rolagem interna: <div> "TalhãoFazendaProdutorÁreaCultura atualSo" rola 332px na horizontal
- **414px**:
  - aviso, rolagem interna: <div> "TalhãoFazendaProdutorÁreaCultura atualSo" rola 308px na horizontal
- **1024px**: [print](prints/talhoes-1024.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Ações de Sequeiro Leste" (32×32px)
- **1440px**: sem falha. [print](prints/talhoes-1440.jpg)

### talhao-detalhe (`/talhoes/100`)

- **320px**:
  - aviso, rolagem interna: <div> "TipoDataÁreaStatusColheita20/10/2026 · 0" rola 272px na horizontal
- **360px**:
  - aviso, rolagem interna: <div> "TipoDataÁreaStatusColheita20/10/2026 · 0" rola 232px na horizontal
- **375px**:
  - aviso, rolagem interna: <div> "TipoDataÁreaStatusColheita20/10/2026 · 0" rola 217px na horizontal
- **390px**: [print](prints/talhao-detalhe-390.jpg)
  - aviso, rolagem interna: <div> "TipoDataÁreaStatusColheita20/10/2026 · 0" rola 202px na horizontal
- **414px**:
  - aviso, rolagem interna: <div> "TipoDataÁreaStatusColheita20/10/2026 · 0" rola 178px na horizontal
- **1440px**: sem falha. [print](prints/talhao-detalhe-1440.jpg)

### calculadora (`/talhoes/100/calculadora`)

- **390px**: sem falha. [print](prints/calculadora-390.jpg)
- **1440px**: sem falha. [print](prints/calculadora-1440.jpg)

### historico-calculos (`/talhoes/100/calculadora/historico`)

- **320px**: [print](prints/historico-calculos-320.jpg)
  - ✗ rolagem-horizontal: área de conteúdo com 332px numa área de 320px
- **390px**: sem falha. [print](prints/historico-calculos-390.jpg)
- **1440px**: sem falha. [print](prints/historico-calculos-1440.jpg)

### revisar-laudo (`/talhoes/100/laudos/1/revisar`)

- **390px**: sem falha. [print](prints/revisar-laudo-390.jpg)
- **1440px**: sem falha. [print](prints/revisar-laudo-1440.jpg)

### biblioteca (`/biblioteca`)

- **320px**: [print](prints/biblioteca-320.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Ações de Deficiência de Boro" (32×32px)
  - aviso, rolagem interna: <div> "NomeTipoFerrugem AsiáticaDoençaLagarta-d" rola 2px na horizontal
- **360px**: [print](prints/biblioteca-360.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Ações de Deficiência de Boro" (32×32px)
- **375px**: [print](prints/biblioteca-375.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Ações de Deficiência de Boro" (32×32px)
- **390px**: [print](prints/biblioteca-390.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Ações de Deficiência de Boro" (32×32px)
- **1024px**: [print](prints/biblioteca-1024.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Ações de Deficiência de Boro" (32×32px)
- **1280px**: [print](prints/biblioteca-1280.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Ações de Deficiência de Boro" (32×32px)
- **1440px**: sem falha. [print](prints/biblioteca-1440.jpg)

### relatorios (`/relatorios`)

- **320px**:
  - aviso, rolagem interna: <div> "Gerado emTipoTalhãoSafraResponsável27/09" rola 499px na horizontal
- **360px**:
  - aviso, rolagem interna: <div> "Gerado emTipoTalhãoSafraResponsável27/09" rola 459px na horizontal
- **375px**:
  - aviso, rolagem interna: <div> "Gerado emTipoTalhãoSafraResponsável27/09" rola 444px na horizontal
- **390px**: [print](prints/relatorios-390.jpg)
  - aviso, rolagem interna: <div> "Gerado emTipoTalhãoSafraResponsável27/09" rola 429px na horizontal
- **414px**:
  - aviso, rolagem interna: <div> "Gerado emTipoTalhãoSafraResponsável27/09" rola 405px na horizontal
- **768px**:
  - aviso, rolagem interna: <div> "Gerado emTipoTalhãoSafraResponsável27/09" rola 67px na horizontal
- **1024px**: [print](prints/relatorios-1024.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Visualizar" (40×37px)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Baixar" (6×37px)
  - aviso, rolagem interna: <div> "Gerado emTipoTalhãoSafraResponsável27/09" rola 91px na horizontal
- **1280px**: [print](prints/relatorios-1280.jpg)
  - ✗ coberto-por-fixo: no fim da rolagem, <button> "Abrir assistente agronômico" cobre <button> "Enviar" (40×40px)
- **1440px**: sem falha. [print](prints/relatorios-1440.jpg)

### perfil (`/perfil`)

- **390px**: sem falha. [print](prints/perfil-390.jpg)
- **1440px**: sem falha. [print](prints/perfil-1440.jpg)

### configuracoes (`/configuracoes`)

- **390px**: sem falha. [print](prints/configuracoes-390.jpg)
- **1440px**: sem falha. [print](prints/configuracoes-1440.jpg)

## Acessibilidade AA (axe, só impacto serious/critical)

| Tela | 390 | 1440 |
|---|---|---|
| login | ✓ | ✓ |
| recuperar-senha | ✓ | ✓ |
| redefinir-senha | ✓ | ✓ |
| definir-senha | ✓ | ✓ |
| dashboard | ✗ 1 | ✗ 1 |
| produtores | ✗ 1 | ✗ 1 |
| produtor-detalhe | ✗ 1 | ✗ 1 |
| fazendas | ✗ 1 | ✗ 1 |
| fazenda-detalhe | ✗ 1 | ✗ 1 |
| talhoes | ✓ | ✓ |
| talhao-detalhe | ✗ 1 | ✗ 1 |
| calculadora | ✗ 1 | ✗ 1 |
| historico-calculos | ✓ | ✓ |
| revisar-laudo | ✓ | ✓ |
| biblioteca | ✓ | ✓ |
| relatorios | ✓ | ✓ |
| perfil | ✓ | ✓ |
| configuracoes | ✓ | ✓ |

### AA: dashboard

- 390px · `color-contrast` (serious, 13×): Elements must meet minimum color contrast ratio thresholds
- 1440px · `color-contrast` (serious, 21×): Elements must meet minimum color contrast ratio thresholds

### AA: produtores

- 390px · `color-contrast` (serious, 2×): Elements must meet minimum color contrast ratio thresholds
- 1440px · `color-contrast` (serious, 3×): Elements must meet minimum color contrast ratio thresholds

### AA: produtor-detalhe

- 390px · `color-contrast` (serious, 1×): Elements must meet minimum color contrast ratio thresholds
- 1440px · `color-contrast` (serious, 1×): Elements must meet minimum color contrast ratio thresholds

### AA: fazendas

- 390px · `color-contrast` (serious, 2×): Elements must meet minimum color contrast ratio thresholds
- 1440px · `color-contrast` (serious, 3×): Elements must meet minimum color contrast ratio thresholds

### AA: fazenda-detalhe

- 390px · `color-contrast` (serious, 2×): Elements must meet minimum color contrast ratio thresholds
- 1440px · `color-contrast` (serious, 2×): Elements must meet minimum color contrast ratio thresholds

### AA: talhao-detalhe

- 390px · `color-contrast` (serious, 2×): Elements must meet minimum color contrast ratio thresholds
- 1440px · `color-contrast` (serious, 5×): Elements must meet minimum color contrast ratio thresholds

### AA: calculadora

- 390px · `color-contrast` (serious, 1×): Elements must meet minimum color contrast ratio thresholds
- 1440px · `color-contrast` (serious, 1×): Elements must meet minimum color contrast ratio thresholds
