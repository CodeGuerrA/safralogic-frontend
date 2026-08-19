# ADR-2 — Tipos gerados do OpenAPI, não escritos à mão

**Data**: 2026-08-12 | **Status**: aceita

## Contexto

O backend é REST puro e não devolve objeto aninhado: `Field` não traz o `Producer` dentro. Além
disso as chaves divergem sistematicamente entre backend e UI. Exemplos reais lidos de
`field-service.js`:

| Backend | UI |
|---|---|
| `farmId` | `propertyId` |
| `identification` | `name` |
| `currentCrop` | `crop` |
| `soilType` | `soilType` **e** `soil` (alias) |

Hoje cada service tem um `mapField()` manual nos dois sentidos, e o `FRONTEND_STANDARDS.md`
determina que o dev **confira os DTOs do backend antes de montar cada pacote**. Quando o backend
renomeia um campo, o frontend não quebra no build — quebra na tela, em runtime, possivelmente na
apresentação.

O `pom.xml` do backend tem `springdoc-openapi-starter-webmvc-ui`. O contrato está publicado em
`/v3/api-docs` e ninguém o estava usando.

## Alternativas consideradas

1. **Continuar escrevendo tipos à mão** — zero setup, e sincroniza com o backend pela memória de
   quem escreveu. É o estado atual, só que com sintaxe de TS: o mesmo bug, agora com a falsa
   sensação de segurança que um tipo escrito à mão dá.
2. **`openapi-typescript` gerando de `/v3/api-docs`** — precisa do backend de pé para regenerar,
   mas o arquivo gerado é commitado, então o build do dia a dia não depende disso.

## Decisão

`openapi-typescript` lendo `/v3/api-docs`, saída em `src/api/generated/schema.d.ts`, commitada e
excluída do lint. Script `npm run api:types`.

## Consequências

- Renomear campo no backend passa a quebrar o **build** do frontend, não a tela. É exatamente a
  inversão que se quer.
- A camada de tradução de DTO continua existindo (a UI tem nomes próprios e isso é legítimo), mas
  agora ela é verificada: se o backend não tem mais `identification`, o mapper não compila.
- Cria dependência de o backend estar rodando para **regenerar**. Não para buildar.
- Enquanto o backend local não sobe (faltam credenciais do Rubatto — ver nota do projeto), os
  tipos são derivados dos `Request`/`Response` Java lidos direto da fonte. É um degrau abaixo, mas
  ainda muito acima de escrever de memória. O codegen substitui quando o backend subir, e qualquer
  divergência acumulada aparece como erro de compilação — que é o comportamento desejado.

## Condição de revisão

Se a spec gerada pelo springdoc se mostrar imprecisa (tipos `object` genéricos, campos faltando),
o valor cai e vale considerar corrigir as anotações no backend — o que é melhoria pro backend de
qualquer forma.
