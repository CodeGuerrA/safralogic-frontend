# ADR-6 — React Hook Form + Zod nos formulários

**Data**: 2026-08-12 | **Status**: aceita

## Contexto

Os formulários do sistema não são pequenos. A análise de solo sozinha tem, segundo o
`BACKEND_REQUIREMENTS.md` e o `soil-units.js`, mais de 25 campos numéricos: acidez e bases
(`phWater, phCaCl2, al, hAl, ca, mg, k, p, s, na, mo`), resultados calculados (`sb, ctc,
ctcEfetiva, v, m, pst`), micronutrientes (`b, cu, fe, mn, zn`) e físicos (`areia, silte, argila,
classeTextural`), cada um com unidade própria.

Visita técnica tem data, hora de início e fim, diagnóstico, atividades, próximas etapas, lista de
diagnósticos selecionados e fotos. Operação tem produto, dosagem, área, equipamento, operador,
carência e reentrada.

Hoje isso é lido do DOM campo a campo e validado com `if`.

## Alternativas consideradas

1. **Estado controlado na mão** — sem dependência, mas re-renderiza o formulário inteiro a cada
   tecla em formulário de 25 campos, e a validação vira uma cascata de `if` sem lugar único de
   verdade.
2. **React Hook Form + Zod** — RHF mantém os campos não controlados e re-renderiza pouco; Zod
   coloca o schema de validação num só lugar, reaproveitável.

## Decisão

React Hook Form com resolver de Zod.

Zod ganha um segundo uso que sozinho já justificaria: **validar a resposta da API em runtime**. O
tipo gerado do OpenAPI (`ADR-2-Tipos-gerados-do-OpenAPI`) é apagado na compilação e não garante
nada sobre o que chega de fato pela rede. Zod checa na fronteira.

## Consequências

- A regra de validação passa a ter um lugar só, e o mesmo schema serve para formulário e para
  resposta da API.
- Mensagem de erro por campo, em português, deixa de ser improviso por formulário.
- É o que torna os formulários da semana 3 (visita, operação, análise de solo) viáveis no prazo.
- Custo: mais um conceito. Mitigado por Zod ser pequeno e por ele aparecer nas duas pontas, o que
  reforça o aprendizado.

## Condição de revisão

Se a validação em runtime se mostrar redundante depois que o codegen estiver estável, dá pra
manter Zod só nos formulários. Não é motivo pra tirar a dependência.
