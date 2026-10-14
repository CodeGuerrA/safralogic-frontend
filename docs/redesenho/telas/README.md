# UI-04 · Redesenho tela por tela

Uma ficha por tela: fluxo, antes e depois (390 e 1366), referências e os critérios do card com a
evidência. Os prints saem de `e2e/prints.spec.ts`:

```bash
PRINTS_DIR=docs/redesenho/telas/depois TELA=produtores npx playwright test e2e/prints.spec.ts --project=w390 --project=w1366
```

`antes/` foi gerado uma vez, no commit em que a Etapa 6 começou (shell do UI-01 já aplicado, telas
ainda sem redesenho).

## Base comum (vale para todas as listas)

- `CabecalhoPagina`: o título é da página (o cabeçalho do app só tem menu e assistente, como no
  protótipo), com uma linha de apoio e a ação principal, que ocupa a largura toda no celular.
- `TabelaDados`: no celular cada linha vira um bloco (nome em cima, o resto embaixo), sem rolagem
  lateral; o nome é **link** para a ficha, então o teclado chega lá (antes só o clique do mouse
  na linha abria a ficha). Vazio, busca sem resultado e erro no mesmo `Aviso`, sempre com o
  próximo passo.
- `EstadoErro`: só mostra a mensagem do servidor quando ela diz algo ao usuário (erro 4xx); falha
  de rede ("Failed to fetch") e erro 5xx viram "O servidor não respondeu. Confira a internet e
  tente de novo; se continuar, avise o suporte."
- `Avatar` neutro (o colorido reprovava no AA e competia com as cores de operação).
- Aviso de confirmação (`sonner`, ADR-14) montado uma vez no app.

## Telas

| Tela | Tipo | Ficha |
|---|---|---|
| Produtores | Lista | [produtores.md](produtores.md) |
| Fazendas | Lista | [fazendas.md](fazendas.md) |
| Talhões | Lista | [talhoes.md](talhoes.md) |
| Biblioteca agrícola | Lista | [biblioteca.md](biblioteca.md) |
| Documentação e relatórios | Lista | [relatorios.md](relatorios.md) |
| Ficha do produtor | Ficha | [produtor-detalhe.md](produtor-detalhe.md) |
| Ficha da fazenda | Ficha | [fazenda-detalhe.md](fazenda-detalhe.md) |
| Ficha do talhão | Ficha | [talhao-detalhe.md](talhao-detalhe.md) |
| Agendamento | Painel | [dashboard.md](dashboard.md) |
| Calculadora | Documento | [calculadora.md](calculadora.md) |
| Histórico de cálculos | Lista | [historico-calculos.md](historico-calculos.md) |
| Meu perfil | Formulário | [perfil.md](perfil.md) |
| Configurações | Formulário | [configuracoes.md](configuracoes.md) |
| Revisar leitura do laudo | Documento | [revisar-laudo.md](revisar-laudo.md) |
| Login, recuperar, redefinir e definir senha | Formulário | [publicas.md](publicas.md) |
