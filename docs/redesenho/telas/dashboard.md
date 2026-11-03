# Agendamento (painel)

Referência: página "Painel" do protótipo aprovado e o
[quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md#painel).

## Fluxo

```mermaid
flowchart LR
  A[Agendamento: agenda] -->|Agendar operação| B[Modal da operação] --> C[Aviso: Operação agendada] --> A
  A -->|linha da agenda| D[Detalhe da operação]
  D -->|Editar| E[Modal da operação] --> C2[Aviso: Operação salva]
  D -->|Excluir| X{Confirmar} --> C3[Aviso: Operação excluída]
  A -->|aba Mês| M[Calendário do mês]
  M -->|arrastar a pílula| R[Remarcar]
  M -->|clicar num dia| B
  M -->|aba Agenda| A
```

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/dashboard-1366.jpg) | ![](antes/dashboard-390.jpg) |
| Depois: agenda | ![](depois/dashboard-1366.jpg) | ![](depois/dashboard-390.jpg) |
| Depois: mês | ![](depois/dashboard-mes-1366.jpg) | ![](depois/dashboard-mes-390.jpg) |

## Critérios do UI-04

| Critério | Como ficou | Evidência |
|---|---|---|
| Uma ação principal | "Agendar operação" no cabeçalho, com a data por extenso | `DashboardPage.test.tsx` |
| O que fazer hoje | Abre na agenda do protótipo: faixa (para hoje, próximos 7 dias, atrasadas, a fazer), "Hoje" com as atrasadas ("Atrasada há 2 dias") e "Próximos 7 dias" agrupado por dia. O calendário do mês fica na aba "Mês" (endereço `?visao=mes`, o Voltar do navegador funciona) | `DashboardPage.test.tsx` |
| Estados com próximo passo | Sem operação: "Agendar a primeira operação"; "Nada para hoje"; erro da base | `DashboardPage.test.tsx` |
| Confirmação após salvar | "Operação agendada", "Operação salva", "Operação excluída" | código |
| AA | Saiu do `PENDENTES_AA`: pílulas do calendário com texto escuro e faixa na cor da operação (antes texto branco sobre a cor, com hora a 80%); dias de outro mês sem opacidade (1,2:1 antes) | `e2e/acessibilidade.spec.ts` (agenda e mês) |
| UI-02 | Saiu do `PENDENTES` (320 e 360): a agenda não tem largura mínima. A visão do mês também entrou na suíte (`dashboard-mes`) e passa nas 9 larguras | `e2e/responsividade.spec.ts` |

**Desvio do protótipo:** o quarto indicador era "Visitas em aberto". O backend só lista visitas
por talhão, então mostrar isso exigiria uma requisição por talhão a cada abertura do painel.
Ficou "A fazer" (total de operações pendentes). Volta a ser possível com um endpoint de visitas
geral.

Também corrigido: "hoje" era calculado em UTC (`toISOString`), e depois das 21h no Brasil a
operação de hoje aparecia como de amanhã (`src/lib/datas.ts`).

## Revisão de 03/11/2026: abas Agenda e Mês

A troca de visão saiu dos botões "Ver o mês" e "Ver a agenda" (cada um num cabeçalho de seção) e virou as abas Agenda e Mês de uma superfície, no padrão das fichas (a troca continua empilhando histórico, para o Voltar do navegador funcionar); as listas de Hoje e Próximos 7 dias perderam a moldura própria; o título do mês sobe só a primeira letra ("Novembro de 2026"). Commit `99ffdff`.
