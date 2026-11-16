# Ficha do talhão

> Revisada em 03/11/2026 (commit `97ba407`): a ficha passou a ser em abas. As seções
> "Fluxo", "Antes e depois" e "Critérios do UI-04" abaixo registram o redesenho UI-04;
> o que vale hoje está em [Revisão de 03/11/2026: abas](#revisão-de-03112026-abas).

Referência: página "Ficha" do protótipo aprovado (é a própria ficha do talhão) e o
[quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#ficha).

## Fluxo

```mermaid
flowchart LR
  A[Ficha do talhão] -->|Abrir calculadora| K[Calculadora]
  A -->|Editar| E[Modal de edição] --> C[Aviso: Talhão salvo]
  A -->|Agendar operação| O[Modal da operação] --> C2[Aviso: Operação salva]
  A -->|Registrar visita| V[Modal da visita] --> C3[Aviso: Visita salva]
  A -->|Enviar laudo| L[Modal do laudo] --> C4[Aviso: Laudo enviado]
  A -->|Iniciar / Encerrar ciclo| Y{Confirmar} --> C5[Aviso do ciclo]
  A -->|Mais ações: Excluir talhão| X{Confirmar exclusão} --> F[Volta à fazenda]
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/talhao-detalhe-1366.jpg) | ![](antes/talhao-detalhe-390.jpg) |
| Depois | ![](depois/talhao-detalhe-1366.jpg) | ![](depois/talhao-detalhe-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Abrir calculadora". Antes eram cinco: o Excluir vermelho e um botão verde em cada painel (Agendar operação, Enviar laudo, Registrar visita, Iniciar ciclo). Agora as ações das seções são neutras e Excluir fica em "Mais ações" | print |
| Resumo do talhão | Faixa do protótipo: área (número grande), próxima operação ("Hoje, às 06:00"; "Atrasada, era 01/10/2026"), operações feitas com a barra | `ResumoTalhao.test.tsx` |
| Seções | Operações, Visitas técnicas e Laudos à esquerda; Ciclos de safra e Dados do talhão à direita | print |
| Estados com próximo passo | Laudo: "Enviar o primeiro laudo"; ciclo sem cultura: "Defina a cultura atual do talhão (em Editar)"; visita sem ciclo: "Inicie um ciclo de safra" | testes dos painéis |
| Confirmação após salvar | Avisos de operação, visita, laudo, ciclo e talhão (salvo, excluído, finalizado, iniciado, encerrado) | código |
| Palavras do agrônomo | "Laudos" (o PDF do laboratório, vocabulário decidido); "22/10/2026 às 07:00" no lugar de "·"; visita "das 07:15 às 08:40" | print |
| AA | Saiu do `PENDENTES_AA`: o tipo de operação era texto branco sobre a cor (3,2:1); agora é ponto colorido e texto escuro (`SeloOperacao`) | `e2e/acessibilidade.spec.ts` |
| UI-02 | Sem falha nas 9 larguras; no celular a área vazia da operação sai | `e2e/responsividade.spec.ts` |
| Teclado | A visita abre pelo título (botão). Antes só o clique do mouse no item abria | `PainelVisitas.test.tsx` |

## Revisão de 03/11/2026: abas

Pedido do Carlos: a ficha tinha seis botões e cinco assuntos em duas colunas, e o produtor
leigo não achava onde agendar, registrar ou enviar.

```mermaid
flowchart LR
  A[Ficha do talhão] --> T{Aba}
  T -->|Operações| O[Agendar operação]
  T -->|Visitas| V[Registrar visita]
  T -->|Laudos e cálculo| L[Enviar laudo / Abrir calculadora]
  T -->|Safras| S[Iniciar / Encerrar safra]
  V -.->|sem safra ativa| T
  S -.->|sem cultura: Definir cultura| E[Editar talhão]
  A -->|Mais ações| M[Editar talhão / Excluir talhão]
```

| O que mudou | Como ficou | Evidência |
|---|---|---|
| Topo | Só o menu ••• (Editar talhão, Excluir talhão); a calculadora foi para a aba Laudos e cálculo | `CabecalhoDetalhe` (`rotuloEditarNoMenu`) |
| Abas | Operações, Visitas, Laudos e cálculo, Safras, numa superfície branca; a aberta fica no endereço (`?aba=`) | `TalhaoDetalhePage.test.tsx` |
| Ação por aba | Um botão verde na linha da busca; o vazio não repete a ação | `Secao` (`BotaoDaSecao`), `TabelaDados` (`ferramentas`) |
| Sem cartão dentro de cartão | Dentro da `Superficie`, tabela, ficha, lista e aviso perdem a moldura (`useMoldura`) | `src/components/ui/superficie.tsx`, `src/components/ui/moldura.ts` |
| Dados do talhão | A seção saiu: fazenda, cultura, solo e área já estão na trilha, no subtítulo e no resumo | crítica do impeccable (24/40) |
| Palavras | "Ciclo" virou "safra" nos textos (Iniciar safra, Safra encerrada) | `PainelCiclo.test.tsx` |
| Estados | Erro de consulta com "Tentar de novo" em cada aba; "Ir para Safras" e "Definir cultura" quando falta algo antes | testes dos painéis |
| Operações feitas | Barra contínua e "N a fazer, M atrasadas"; aguenta 10+ operações | `ResumoTalhao.test.tsx` |
| Colheita | Ícone da espiga no lugar da tesoura | `src/features/operacoes/aparencia.ts` |
| UI-02 e AA | 9 larguras e axe sem falha | `e2e/responsividade.spec.ts`, `e2e/acessibilidade.spec.ts` |

## Revisão de 16/11/2026: ficha em uma caixa

A faixa de três números (`ResumoTalhao`) saiu e o `ResumoTalhao.test.tsx` foi junto: as linhas acima
que o citam descrevem a versão de 03/11. O topo agora é o `ResumoDaFicha` (o que precisa de atenção,
com Remarcar, e os dados em rótulo e valor) com a linha da safra embaixo; a evidência passou a ser
`TopoDoTalhao.test.tsx` e `LinhaDaSafra.test.tsx`. As visitas deixaram a linha do tempo
(`VisitaTimelineItem`, removido) e viraram tabela, como as outras abas (`PainelVisitas.test.tsx`).
