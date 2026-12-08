# Research: Página "Brasil em maquete"

Pesquisa feita em 2026-12-07 sobre o `sm-gastos` de dev ("Dados de 02/12/2026"), o código do
`app-gastos-parlamentares` (branch `007-gastos-app`) e o protótipo em HTML aprovado no mesmo dia.
As consultas de verificação usaram `DEFINE MEASURE` (medidas só da consulta, nada publicado).

## R1. O que as medidas existentes já respondem

**Decisão**: usar as medidas existentes para o grão UF × mês e para os recortes região × mês e
Brasil × mês: `[Gasto líquido]`, `[Deputados com despesa]`, `[Gasto médio por deputado]`,
`[Variação vs mesmo mês do ano anterior]` e, para o fim da linha do tempo,
`[Último dia de mês completo]`.

**Evidência** (consultas de 2026-12-07):

| Verificação | Resultado |
|---|---|
| `[Último dia de mês completo]` | 31/10/2026: nov/26 (R$ 1,3 mi lançados) fica fora, igual ao corte do protótipo |
| UF × mês, quatro medidas | 2.660 linhas em 0,9 s; variação vazia em 2019 (sem 2018) e depois do último mês completo |
| região × mês | variação, deputados e gasto por deputado respondem por região |
| Brasil, out/26 | gasto R$ 14,54 mi, 485 deputados, R$ 29.839 por deputado, variação −22,1% |

**Por que medidas e não somas no app**: `[Deputados com despesa]` é contagem distinta, e
`[Gasto médio por deputado]` só conta quem é deputado (`Tipo membro = "Deputado"`). Somar UFs no app,
como o protótipo fazia, dá outro número. O total do Brasil do modelo também inclui as despesas sem
UF. O protótipo mostrava R$ 155,5 mi acumulados em out/26, e o modelo dá R$ 156,3 mi. Isso confirma
a FR-011: o app não soma nem divide.

**Alternativas consideradas**: calcular região e Brasil no app a partir das UFs. Rejeitada pela FR-011
e porque a contagem distinta não soma.

## R2. Medidas novas

**Decisão**: três medidas novas na tabela `Despesas`, pasta "Página Maquete", sem mudar nenhuma
medida existente ([contrato](contracts/sm-gastos-medidas-maquete.md)):

1. `[Gasto acumulado no ano]`: gasto de janeiro até o mês do contexto (`DATESYTD`), em branco
   depois do último mês completo.
2. `[Acumulado no ano até o mês, variação]`: o acumulado contra o mesmo período do ano anterior,
   em branco sem base ou depois do último mês completo. É diferente da medida existente
   `[Acumulado no ano, variação]`, que fica presa ao último mês completo e serve à página
   "Variações" do relatório.
3. `[Gasto sem UF]`: gasto das despesas com `UF[UF] = "Não informado"`, por mês, para a nota do
   que fica fora do mapa.

**Evidência**: com `DEFINE MEASURE`, Brasil em out/26 deu acumulado R$ 156,3 mi, variação −23,4%,
sem UF R$ 67,3 mil; em out/25, R$ 204,2 mi e +2,1%. Sem a guarda do último mês completo, o
acumulado gerava linhas até o fim do calendário (576 linhas de região × mês em vez de 564), por
isso a guarda entra na definição.

**Alternativas consideradas**: reaproveitar `[Acumulado no ano, variação]`. Rejeitada porque não
responde mês a mês. Mostrar só o total sem UF do período, e não o do mês, exigiria somar meses no
app ou criar uma quarta medida. A nota por mês é mais útil durante o play e não pede soma.

## R3. Corte da linha do tempo

**Decisão**: o corte fica no DAX das consultas, com um filtro de `SUMMARIZECOLUMNS` sobre
`'Calendário'[Data] <= [Último dia de mês completo]`. O app recebe só os meses válidos e não compara
datas.

**Racional**: a regra de "mês completo" é do modelo e já é usada pelas variações. As medidas com
`DATEADD` e `DATESYTD` substituem o filtro de `'Calendário'[Data]` dentro delas, então o filtro do
corte não atrapalha a base do ano anterior. A conferência de paridade (quickstart §3) confirma isso
na implementação.

**Alternativa**: o app ler `[Último dia de mês completo]` e descartar os meses seguintes. Funciona,
mas espalha a regra pelo código.

## R4. Biblioteca 3D

**Decisão**: `three` (MIT) usado direto num componente React com `useEffect`, carregado só quando a
aba é aberta (`React.lazy`). O pós-processamento de brilho vem de `three/addons`.

**Racional**: o protótipo aprovado é three.js imperativo e passa quase linha a linha. É uma
dependência só, e o componente recebe dados e seleção por props e devolve eventos (passar o ponteiro,
clicar), o que mantém a cena isolada do resto da página. O carregamento tardio evita que as três
páginas da 007 baixem cerca de 150 KB a mais.

**Alternativas consideradas**: `@react-three/fiber` com `@react-three/drei`. A integração com React é
mais declarativa, mas são duas dependências a mais e reescreveria o protótipo, sem ganho para uma cena
só (Princípio VII). Uma biblioteca de mapas (deck.gl, MapLibre) traria tiles e projeção, mas não a
estética de maquete e pesa mais.

## R5. Malha das UFs

**Decisão**: malha do IBGE (API de malhas v3, `paises/BR`, `intrarregiao=UF`, `qualidade=minima`,
GeoJSON) baixada por um script versionado em `tools/app/`. O script troca o código IBGE pela sigla,
arredonda as coordenadas a três casas e grava `apps/app-gastos-parlamentares/src/paginas/maquete/malha-uf.json`
(cerca de 60 KB). O app importa o JSON, que vai no pacote da aba.

**Racional**: a malha é de domínio público, muda raramente e não pode depender de serviço externo em
tempo de execução (FR-014). Três casas decimais equivalem a cerca de 100 m, o que basta para a escala
da maquete. O protótipo usou a mesma malha: 27 polígonos, cerca de 100 KB antes do arredondamento.

**Alternativas**: arquivo em `public/` buscado por `fetch`. Daria mais um estado de carregamento sem
ganho, então ficou de fora. Malhas de terceiros (Natural Earth e outras) ficaram de fora porque o
IBGE é a fonte oficial.

## R6. Cor por variação

**Decisão**: escala contínua desenhada no app: aço `#5E646C` (−40% ou menos), prata `#C5C9CE` (0%)
e Ember `#F02A32` (+40% ou mais), com grafite `#33373E` para "sem comparação". A variação vem da
medida, e o app só a converte em cor.

**Racional**: na 007, as cores por valor vinham de medidas de cor em faixas (mapa de calor), para
igualar o relatório. Aqui não há visual do relatório para igualar, e uma maquete 3D precisa de cor
contínua para a transição suave entre meses. A FR-011 da 008 permite ao app "formatar, escalar e
desenhar", e a escala é desenho. Os limites ±40% vieram do protótipo: a maior parte das variações
mensais por UF fica nesse intervalo.

## R7. Carga dos dados e desempenho

**Decisão**: quatro consultas em paralelo ao abrir a aba (UF × mês, região × mês, Brasil × mês e
textos), cada uma com cache como nas outras páginas. Trocar de mês, de métrica, de região ou de UF
só escolhe linhas já carregadas, sem nova consulta.

**Racional**: são cerca de 2.540 linhas de UF × mês, 470 de região × mês e 94 de Brasil × mês, e cada
consulta levou de 0,9 a 2 s. Em paralelo ficam abaixo dos 5 s da SC-002, e a troca de mês sem
consulta atende a SC-003. Filtrar por região com `TREATAS` a cada clique custaria uma consulta por
interação, sem ganho, porque o recorte por região já vem pronto do modelo.

## R8. Acessibilidade e movimento

**Decisão**:
- `prefers-reduced-motion`: sem rotação automática, sem partículas, troca de mês sem animação.
- Texto alternativo da maquete montado a cada mês com os números já carregados (as três UFs de
  maior gasto e a variação do Brasil), num elemento com `aria-live="polite"` que só anuncia com a
  animação parada.
- Seleção de UF por teclado pelo ranking. A maquete em si não precisa de foco por UF.
- Sem WebGL (detectado na criação do contexto): aviso no lugar da cena, e o resto da página segue.

## R9. Riscos

| Risco | Mitigação |
|---|---|
| A hospedagem do Fabric App (iframe, CSP) bloquear WebGL ou workers | Validar na primeira publicação (quickstart §2) antes das US2 e US3; o three.js não usa workers nem recurso externo |
| As medidas novas mudarem o relatório | Só medidas novas, numa pasta nova; o teste do relatório (`test_relatorio_gastos.py`) roda no PR |
| O fim do Trial (~2026-12-28) antes da entrega | SC-006 em 2026-12-21; captura e vídeo no repositório |
| Desempenho em notebook fraco | Pixel ratio limitado a 2, brilho desligável, partículas com teto de 700 |
