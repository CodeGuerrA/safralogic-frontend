# ADR-1 — React + Vite + TypeScript no lugar de Bootstrap + JS vanilla

**Data**: 2026-08-12 | **Status**: aceita

## Contexto

O frontend tem 19.349 linhas sem `package.json`, sem build, sem teste e sem lint. Cada uma das 14
páginas declara de 15 a 25 `<script>` na mão, e a ordem entre eles é significativa — `auth-guard.js`
precisa ser o primeiro, `api-client.js` antes de qualquer service. Não há como garantir isso a não
ser por revisão humana de HTML.

A task do Trello pede a migração para React. A pergunta real não era "React sim ou não", era se
entrava com TypeScript.

## Alternativas consideradas

1. **React + JS** — curva zero vindo do vanilla atual. Mas os mapeamentos de DTO continuam
   manuais e sem rede: hoje cada service tem uma função `mapField()` traduzindo `farmId` para
   `propertyId`, `identification` para `name`, e criando aliases (`.soil` e `.soilType` para o
   mesmo valor). O `FRONTEND_STANDARDS.md` gasta 30 linhas ensinando a fazer isso à mão e a
   conferir os DTOs do backend antes de montar cada pacote. Isso é convenção que alguém precisa
   lembrar — e na semana da banca ninguém lembra.
2. **React + TypeScript** — custo de aprendizado real para quem vem de ES5, mas o backend expõe
   `springdoc-openapi`. Com os tipos gerados de `/v3/api-docs`, divergir do contrato deixa de ser
   tela em branco e vira erro de compilação.

## Decisão

React 19 + Vite 8 + TypeScript 5.9.

O TS não entrou por preferência estética: entrou porque **existe uma fonte de verdade de graça no
backend** e sem tipagem ela não pode ser aproveitada. Ver `ADR-2-Tipos-gerados-do-OpenAPI`.

TS fixado em 5.9 (não 6.x) porque `openapi-typescript` declara peer `^5.x`. Com prazo de um mês,
brigar com incompatibilidade de toolchain é o pior uso possível do tempo.

## Consequências

- Build, lint e teste passam a existir. As 5 dependências de CDN (Bootstrap, SweetAlert2, marked,
  FullCalendar, Font Awesome) viram bundle local: **sem rede na sala da banca o sistema continua
  abrindo**.
- A ordem de `<script>` deixa de ser um contrato invisível — vira import.
- O `FRONTEND_STANDARDS.md` inteiro morre (IIFE, ES5, `var` obrigatório, export via `window`).
  Precisa ser reescrito, não atualizado.
- O Rubatto precisa estar confortável com TS para defender na banca. Isso é requisito do projeto,
  não detalhe: tipo que ele não sabe explicar é pior que JS que ele sabe.

## Condição de revisão

Se o codegen do OpenAPI se mostrar inviável (spec incompleta ou muito divergente da realidade), o
principal argumento a favor do TS cai e vale reavaliar — mas nesse ponto o problema real seria a
qualidade do contrato do backend, não a linguagem.
