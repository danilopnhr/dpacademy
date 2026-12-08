# Desempenho da maquete (T027, SC-002 e SC-003, quickstart §5)

- **App**: publicado no ws-dev em 2026-12-08.
- **Medição**: feita pelo engenheiro no navegador, com o DevTools aberto e "Disable cache" ligado, Ctrl+F5 em `#maquete`.
- **Tempo até o último elemento preenchido**: momento em que a última das quatro consultas da maquete
  entregou o resultado à página (`window.__temposDasConsultas`, campo `quando`), menos
  `performance.timeOrigin`.

## Resultado

| Critério | Meta | Resultado | Situação |
|---|---|---|---|
| SC-002: abertura com cache limpo, mediana de cinco | ≤ 5 s | 5,21 a 5,36 s | **não atingida por pouco** |
| SC-003: troca de mês pelo deslizante e pelo play | nenhuma requisição nova | lista Fetch/XHR vazia | atingida |

## Aberturas (s)

| Versão | Aberturas | Mediana |
|---|---|---|
| `007e03a`: consultas só depois do pedaço da maquete | 5,65 · 34,3 · 5,83 · 5,30 · 5,34 | 5,65 |
| `0ae6bbb`: consultas em paralelo com o pedaço da maquete | 5,36 · 6,69 · 5,21 · 4,52 | 5,21 a 5,36 com qualquer quinta medição (é o terceiro valor dos cinco) |

A abertura de 34,3 s teve uma consulta de 16 s: o modelo Direct Lake frio, carregando colunas na
primeira consulta depois de um tempo parado.

## Para onde vai o tempo

Uma abertura com `0ae6bbb` (lenta, 15,7 s), pelos tempos de recurso do navegador:

| Trecho | Início → fim (ms) | Duração | Quem controla |
|---|---|---|---|
| HTML da página | 0 → 1.668 | 1,7 s | hospedagem do Fabric App (acesso com login) |
| Bundle principal, 780 KB comprimido | 1.773 → 3.753 | 2,0 s | template do app, comum às quatro páginas |
| DOM pronto → primeira chamada do app | 4.012 → 7.972 | 4,0 s | login no Fabric (SDK do Rayfin) |
| Pedaço da maquete, 174 KB comprimido | 7.972 → 9.640 | 1,7 s | em paralelo com as consultas |
| Cinco chamadas ao conector (quatro da maquete e a data dos dados) | 7.982 → 15.679 | 4,9 a 7,7 s | modelo `sm-gastos`, lento nessa abertura |

Nas aberturas normais as consultas levam cerca de 2 s; o resto vem antes de o app pedir dados.

## O que foi feito

`0ae6bbb`: ao abrir `#maquete`, o app dispara as quatro consultas junto com o download do pedaço
do three.js (`precarregarConsultas`, pelo cache do template, que junta chamadas iguais em
andamento). Ganho de cerca de 0,3 s na mediana.

## Pendência

Diminuir o bundle principal (780 KB comprimido, 2 s de download sem cache) é o único ganho ainda
possível no app, talvez de 1 s. Ele é código do template, usado pelas quatro páginas da 007 e da 008,
e fica para uma feature própria. O HTML e o login dependem da plataforma.
