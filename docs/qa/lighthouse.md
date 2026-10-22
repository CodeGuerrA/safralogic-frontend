# Lighthouse: acessibilidade e boas práticas

Rodado em 21/10/2026 com o Lighthouse 13.5 (Node, modo navegação), no Chrome, nas telas do modo
demo (`?demo=1`, servidor de desenvolvimento). Computador usa a configuração desktop do Lighthouse;
celular, a padrão (Moto G, 412 px). Desempenho fica de fora: no servidor de desenvolvimento o número
não vale; ele se mede no build de produção com o rastro do DevTools.

| Tela | Acessibilidade (computador) | Boas práticas (computador) | Acessibilidade (celular) | Boas práticas (celular) |
|---|---|---|---|---|
| login | 100 | 100 | 100 | 100 |
| recuperar-senha | 100 | 100 | 100 | 100 |
| dashboard | 100 | 100 | 100 | 100 |
| dashboard-agenda | 100 | 100 | 100 | 100 |
| produtores | 100 | 100 | 100 | 100 |
| produtor-detalhe | 100 | 100 | 100 | 100 |
| fazendas | 100 | 100 | 100 | 100 |
| fazenda-detalhe | 100 | 100 | 100 | 100 |
| talhoes | 100 | 100 | 100 | 100 |
| talhao-detalhe | 100 | 100 | 100 | 100 |
| calculadora | 100 | 100 | 100 | 100 |
| historico-calculos | 100 | 100 | 100 | 100 |
| revisar-laudo | 100 | 100 | 100 | 100 |
| biblioteca | 100 | 100 | 100 | 100 |
| relatorios | 100 | 100 | 100 | 100 |
| perfil | 100 | 100 | 100 | 100 |
| configuracoes | 100 | 100 | 100 | 100 |

Redefinir e definir senha ficam fora porque abrem só com o link do e-mail; o axe do
`e2e/acessibilidade.spec.ts` cobre as duas.

**Aviso sem peso na nota:** `label-content-name-mismatch` no Agendamento (computador). É a grade do
FullCalendar: cada dia é anunciado pela data (`aria-labelledby` no número) e o texto visível também
tem as operações do dia. Marcação interna da biblioteca, não do nosso código.
