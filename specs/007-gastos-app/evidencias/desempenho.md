# Desempenho (T027, quickstart §5, SC-002)

- **Data**: 2026-12-09, medições feitas pelo engenheiro no mesmo navegador, na mesma rede e na mesma máquina.
- **Modelo**: `sm-gastos` no ws-dev, Direct Lake, dados de 02/12/2026, capacidade Trial.
- **Medida**: tempo do clique até o último visual da página preenchido, cronometrado à mão em segundos.
  Foram 5 rodadas por lado.

## Método e desvio do quickstart

O quickstart previa abrir cada página pelo link, numa aba nova. No app isso não funciona: o login do app
fica só na memória da página, então qualquer aba nova ou F5 pede o login do Entra de novo. Com isso, o
login entraria no tempo.

Por isso, os dois lados foram medidos na **primeira visita de cada página numa sessão nova**. O cache de
consultas do app (`src/lib/query-cache.ts`) e o do Power BI duram a sessão, então a primeira visita
carrega do zero.

- **App**: aba nova em `#maquete` e login, sem cronometrar. A página Brasil em maquete usa consultas
  diferentes das três medidas. Depois, clique nas abas Emendas, Calendário e Confiança no dado,
  cronometrando cada uma. Ao final, a aba é fechada.
- **Relatório**: aba nova na Capa, botão "Visão geral" (cai em Emendas) e abas do rodapé Calendário,
  Variações e Confiança, cronometrando cada uma. Ao final, a aba é fechada. Variações foi medida, mas não
  entra na comparação.

O cronômetro manual tem erro de uns 0,2 a 0,3 s (tempo de reação), da mesma ordem das diferenças
entre os lados.

## Tempos (s)

| Página | Lado | 1 | 2 | 3 | 4 | 5 | Mediana |
|---|---|---|---|---|---|---|---|
| Emendas | App | 1,10 | 2,64 | 1,13 | 1,16 | 1,04 | **1,13** |
| Emendas | Relatório | 2,45 | 2,89 | 1,51 | 0,99 | 1,50 | **1,51** |
| Calendário | App | 2,28 | 1,34 | 1,25 | 0,99 | 1,05 | **1,25** |
| Calendário | Relatório | 1,54 | 1,48 | 1,50 | 1,45 | 1,33 | **1,48** |
| Confiança no dado | App | 1,59 | 1,50 | 1,32 | 1,31 | 1,16 | **1,32** |
| Confiança no dado | Relatório | 1,75 | 1,23 | 1,48 | 1,57 | 1,58 | **1,57** |
| Variações (fora da comparação) | Relatório | 1,46 | 1,16 | 1,53 | 1,36 | 1,53 | 1,46 |

## Resultado

- **SC-002 atendido nos dois lados**: todas as medianas ficaram abaixo de 1,6 s, e a meta é ≤ 5 s.
- **O app teve mediana menor nas três páginas**, de 0,23 a 0,38 s a menos (Emendas −0,38 s, Calendário
  −0,23 s, Confiança −0,25 s). A diferença fica perto do erro do cronômetro manual. O sentido, porém, é
  o mesmo nas três páginas.
- **O relatório oscilou mais em Emendas** (0,99 a 2,89 s). O app teve um tempo alto isolado em Emendas
  (2,64 s) e outro no Calendário (2,28 s).
- O tempo das consultas DAX ficou parecido nos dois lados, porque é o mesmo modelo Direct Lake e a mesma
  capacidade. A diferença provável está na renderização: o app desenha poucos elementos com Vega e HTML,
  e o relatório carrega os visuais do Power BI.

**Veredito do critério 4: empate**, com vantagem leve do app. Os dois estão muito abaixo da meta, e a
diferença medida é da ordem da precisão do método.
