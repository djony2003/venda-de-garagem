# DNunesTech: loja em dnunestech.com.br

Para mudar preço, quantidade ou marcar como vendido, edite **somente o `itens.json`**.

| Para | Mude |
| --- | --- |
| Alterar o preço | `"preco": 529` (número, sem R$ nem ponto) |
| Alterar a quantidade | `"quantidade": 11` |
| Marcar como vendido | `"vendido": true` |
| Mostrar o selo "Novo!" | `"novo": true` |

- `id` é o número do link do produto (`#item-9`). **Nunca mude nem reaproveite um id.** Produto novo recebe o próximo número livre, em qualquer posição da lista.
- A ordem da lista é a ordem na página.
- `quantidade: null` é para itens sem contagem, como "Par" ou "Kit com 8 fans". Com `0`, o item aparece como vendido.
- Nas descrições (`specs`), `{quantidade}` e `{preco}` são trocados sozinhos pelos valores do item.
- Produto novo: coloque as fotos na pasta `fotos/` e os caminhos em `fotos`. A primeira é a capa.
- `css/estilo.css` é o visual e `js/loja.js` é o comportamento. Não precisam mudar para atualizar produtos.

## Painel de edição

Em `dnunestech.com.br/painel/` dá para mudar preço, quantidade e vendido pelo celular. Ele grava o `itens.json` nesta branch com uma chave do GitHub, que fica só no aparelho do dono. Nunca coloque a chave neste repositório.
