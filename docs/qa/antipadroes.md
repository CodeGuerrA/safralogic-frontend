# Os 22 antipadrões do método do Carlos

Conferência de 21/10/2026, nas 19 telas em 390 e 1440 px (modo demo, com a moldura verde), mais
busca no código. "Corrigido" quer dizer que achei e mudei nesta rodada.

| # | Antipadrão | Situação |
|---|---|---|
| 1 | Gradiente roxo em tudo | Ok. Sobrou só a cortina escura sobre a foto do login, que existe para o texto ser lido. **Corrigido:** o degradê das telas de senha virou o verde sólido da moldura |
| 2 | Cartão dentro de cartão | Ok. Seções da ficha são lista ou tabela com borda, sem cartão em volta |
| 3 | Cantos redondos exagerados | Ok. Botão e campo com 8 px, cartão 16 px, modal 20 px (`DESIGN.md`) |
| 4 | Brilho colorido de enfeite | **Corrigido:** as duas manchas coloridas borradas atrás da janela do Assistente saíram |
| 5 | Emoji no lugar de ícone | Ok. Nenhum emoji no código das telas |
| 6 | Texto demais dentro dos cartões | Ok. Fichas com rótulo e valor; descrição longa só onde é o conteúdo (visita) |
| 7 | Gráfico que não serve para decidir nada | Ok. Não há gráfico; a faixa de resumo traz número com unidade |
| 8 | Tudo centralizado | Ok. Conteúdo alinhado à esquerda; centralizado só o cartão das telas de senha |
| 9 | Muitos estilos de botão | Ok. Principal (verde, um por tela), secundário com borda, ação de seção e menu "…" |
| 10 | "Powered by AI" sem função | Ok. O Assistente tem nome do que faz e abre uma conversa |
| 11 | Faixa colorida na lateral do cartão | Ok. Categoria é ponto, não faixa (`SeloOperacao`, calendário) |
| 12 | Bolinha de status sem significado | Ok. O ponto da operação vem com o nome; o estado vem escrito ("Pendente", "Finalizada") |
| 13 | Cara de kit sem mexer | Ok. Tokens próprios (neutros tingidos, moldura verde, escala de tipo) |
| 14 | Toda tela vira painel | Ok. Só o Agendamento tem faixa de números; listas e fichas não |
| 15 | Cartões de mesmo peso lado a lado | Ok. Na faixa do Agendamento o "Para hoje" domina (mudança do Carlos em 14/10) |
| 16 | Espaçamento igual em tudo | Ok. Escala linha 12 / bloco 20 / seção 32 px |
| 17 | Estados esquecidos | Ok. Vazio, carregando e erro com o próximo passo; os 23 avisos de confirmação testados (`e2e/avisos.spec.ts`) |
| 18 | Texto de enfeite ou de mentira | Ok. A frase do login descreve o que o sistema faz |
| 19 | Animação em tudo | Ok. Animação só ao abrir modal, gaveta e menu, e respeita "menos movimento" |
| 20 | Caixa-alta acima do título e "A · B · C" | **Corrigido:** saiu `ui/table.tsx`, que não era usado e tinha cabeçalho em caixa-alta. O campo UF fica em maiúsculas porque a sigla é assim |
| 21 | Vidro e desfoque de enfeite | **Corrigido:** a janela do Assistente virou cartão sólido; o selo da marca no login perdeu o desfoque |
| 22 | Ícones misturados | Ok. Só `lucide-react` |

O detector do impeccable (`detect --json src/`) também deu 0 achados.
