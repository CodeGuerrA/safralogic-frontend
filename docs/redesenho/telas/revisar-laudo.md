# Revisar leitura do laudo (documento)

Referências: `.impeccable/refs/revisao-laudo/` e o [quadro do UI-04](../../../.impeccable/refs/quadro-ui04.md).
A ferramenta (PDF ao lado, uma aba por camada, "Confirmar leitura" como ação única) foi
desenhada na entrega EXT-08 e já seguia o padrão; aqui entrou o que faltava.

## Antes e depois

| | 1366 | 390 |
|---|---|---|
| Antes | ![](antes/revisar-laudo-1366.jpg) | ![](antes/revisar-laudo-390.jpg) |
| Depois | ![](depois/revisar-laudo-1366.jpg) | ![](depois/revisar-laudo-390.jpg) |

O "antes" foi regerado com o laudo de exemplo: o print original mostrava só "Laudo não
encontrado", porque o modo demo não tinha laudo.

## O que mudou

| Ponto | Como ficou | Evidência |
|---|---|---|
| Laudo de exemplo no modo demo | Laudo do talhão 12, lido pela IA, com duas camadas (a 20–40 cm divergente, para mostrar "Atenção"), PDF gerado na hora e classes da região; revisar grava e marca como revisado | `src/dev/demo.ts` |
| UI-02 | Com dados de verdade a suíte achou duas falhas que o "não encontrado" escondia: em 1024 as duas colunas não cabiam ao lado do menu (agora lado a lado só a partir de 1280; abaixo, "Ver o PDF"), e o rodapé reservava 80 px para o botão flutuante que não existe mais | `e2e/responsividade.spec.ts` |
| Detector | O rodapé "Confirmar leitura" é `sticky`: passa a ser tratado como fixo (pode cobrir no meio da rolagem, não no fim) | `e2e/inspecao.ts` |
| AA | Sem violação, agora testado com a tela cheia | `e2e/acessibilidade.spec.ts` |

As faixas de classe do modo demo são simplificadas e marcadas como tal na tela
("faixas simplificadas do modo demo"); não são recomendação agronômica.
