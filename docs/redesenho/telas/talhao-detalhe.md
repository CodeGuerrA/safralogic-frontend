# Ficha do talhão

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
