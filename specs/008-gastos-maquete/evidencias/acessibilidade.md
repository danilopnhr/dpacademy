# Acessibilidade da maquete (T026, FR-016, quickstart §4)

- **App**: publicado no ws-dev em 2026-12-08 com o commit `007e03a` (correção de contraste abaixo).
- **Conferência no navegador**: feita pelo engenheiro, no Chrome e no Edge.

## Resultado

| Item | Como | Resultado |
|---|---|---|
| Só teclado | Tab e Shift+Tab, Enter ou espaço, setas no deslizante | Tab passa por abas, seletor da altura, play, deslizante, ranking e regiões, com foco visível; Enter ou espaço seleciona UF e região; as setas mudam o mês |
| Contraste do texto ≥ 4,5:1 | cálculo WCAG sobre os tokens de `src/global.css` | atendido depois da correção (abaixo) |
| Texto alternativo | Narrador do Windows, animação parada | lido ao trocar de mês ("Em out/26, as UFs com maior gasto foram SP (R$ 1,7 mi), BA (R$ 1,6 mi) e …"); durante o play não anuncia cada mês |
| Reduzir movimento | "Efeitos de animação" desligado no Windows | sem rotação, sem partículas, troca de mês sem animação (conferido na T020) |
| Sem WebGL | Edge com `--disable-webgl` e perfil separado | aviso "Seu navegador não mostra 3D. Os números estão nos cartões, no ranking e na série." no lugar da maquete; cartões, ranking e série funcionando |

## Contraste

| Texto | No obsidian `#08090B` | No grafite `#17191D` |
|---|---|---|
| Gelo `#ECEEF0` | 17,1:1 | 15,1:1 |
| Prata `#C5C9CE` | 12,0:1 | 10,6:1 |
| Ember `#F02A32` | 4,8:1 | 4,3:1 |
| Aço `#62676E` | 3,5:1 | 3,1:1 (nunca texto; colunas da série, mínimo 3:1 para elementos gráficos) |

O Ember em texto de 12 px no grafite ficava abaixo de 4,5:1 na dica, nos rótulos da cena e na linha
do cartão "Acumulado no ano". Correção em `007e03a`: alta em gelo nesses textos, com a seta ▲ como
sinal; o Ember ficou só no valor de 24 px em negrito do cartão "Vs mesmo mês do ano anterior"
(texto grande, mínimo 3:1) e em marcas que não são texto. O eixo da série passou de `#8E939A`
(token `medio` do app, fora do brand book) a prata, e as colunas dos meses passados, a aço.

## Fora da 008

`EstadoDoVisual` (007) mostra mensagens de erro em Ember de 14 px no grafite, com o mesmo 4,3:1.
