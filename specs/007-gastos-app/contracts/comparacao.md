# Contrato: comparação app × relatório

Documento final em `specs/007-gastos-app/comparacao.md`, sobre as três páginas equivalentes
(Emendas, Calendário, Confiança no dado), com o mesmo `sm-gastos` de dev e a mesma data dos dados.
Evidências em `specs/007-gastos-app/evidencias/`. Cada critério tem: o que foi medido, evidência do
relatório, evidência do app, veredito (relatório melhor, app melhor, empate) e observação.

| # | Critério | Como medir |
|---|---|---|
| 1 | Fidelidade dos números | Paridade de todas as consultas do contrato do app com os visuais do relatório (quickstart §3); divergências = 0 esperado |
| 2 | Fidelidade visual | Capturas lado a lado (PDF do relatório, PNG do app pelo Playwright); fontes da marca, cores, mapa de calor |
| 3 | Interatividade | Filtros, dicas, destaque cruzado entre visuais, detalhamento, exportação de dados pelo leitor |
| 4 | Desempenho | Tempo do clique na página até o último visual preenchido, 5 medições por página, mediana (SC-002) |
| 5 | Esforço de desenvolvimento | Horas registradas por página e linhas de código ou arquivos de definição alterados |
| 6 | Versionamento e CI/CD | Git integration, deploy automático para prd, identidade de automação, testes no PR |
| 7 | Publicação e compartilhamento | Passos para publicar, quem consegue abrir, licença do leitor, app da organização |
| 8 | Acessibilidade | Navegação por teclado, contraste, texto alternativo, leitor de tela (Narrador) |
| 9 | Consumo de capacidade | CU no Capacity Metrics para as duas experiências, se o app estiver instalado; senão, registrar a ausência |
| 10 | Governança e segurança | Autenticação, RLS, rótulos de sensibilidade, linhagem no workspace, auditoria |
| 11 | Custo e licenciamento | O que cada um exige fora do Trial (Fabric, Pro, leitor gratuito) |
| 12 | Manutenção | O que muda quando entra uma medida ou página nova; dependência de preview |

Fecha com: tabela-resumo dos vereditos e a recomendação de quando usar cada um, que vai para a
ADR-007.
