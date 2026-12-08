# Implementation Plan: Página "Brasil em maquete" no `app-gastos-parlamentares`

**Branch**: `008-gastos-maquete` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-gastos-maquete/spec.md`

## Summary

Uma quarta aba no Fabric App da 007 com a maquete 3D do Brasil. Cada UF é um bloco, a altura é o
gasto da cota no mês (total ou por deputado) e a cor é a variação contra o mesmo mês do ano anterior.
A página tem play de jan/2019 ao último mês completo e, em volta, cartões, ranking, regiões e a
série mensal. Quatro consultas DAX carregam tudo na abertura. Trocar de mês, métrica, região ou UF
só escolhe linhas já carregadas.

Os números vêm de medidas. Três delas são novas no `sm-gastos`: acumulado no ano até o mês, a
variação desse acumulado e o gasto sem UF. A cena usa `three` direto num componente React carregado
só quando a aba abre, com a malha do IBGE versionada no app. A base é o protótipo de 2026-12-07,
conferido com dados reais (research R1 e R2).

## Technical Context

**Language/Version**: TypeScript 5.7, React 19 (app da 007); DAX (medidas e consultas); Python 3.11
(teste de contrato e script da malha); PowerShell 7 (scripts de `tools/`)

**Primary Dependencies**: as do app da 007 (Rayfin client e conector `fabric-semanticmodel`,
`@microsoft/fabric-visuals`, Tailwind 4, Vite 8), mais `three` (MIT), que é a única dependência nova

**Storage**: N/A. Lê o `sm-gastos` (Direct Lake sobre a `gold_gastos`); a malha vai como JSON
estático no pacote

**Testing**: `pytest` (`tests/unit/test_app_gastos.py`, que passa a ler também o contrato da 008, e
`test_relatorio_gastos.py`, que garante o relatório sem mudança); `vitest` só nas funções puras
(cor, escala, texto alternativo), se o engenheiro pedir; validação manual no quickstart

**Target Platform**: navegador de computador com WebGL, dentro do Fabric App (preview) no
`ws-dev-dpacademy`

**Project Type**: página nova num web app estático já existente, mais medidas num modelo
semântico existente

**Performance Goals**: aba completa em até 5 s (quatro consultas de 0,9 a 2 s em paralelo); troca de
mês abaixo de 0,3 s sem consulta; animação fluida em notebook comum

**Constraints**: nenhum número calculado no app (FR-011); nenhuma coluna de `Deputado` nem de
`Fornecedor` (FR-012); nenhum serviço externo em tempo de execução (FR-014); custo zero; entrega até
2026-12-21

**Scale/Scope**: cerca de 2.540 linhas de UF × mês, 470 de região × mês e 94 de Brasil × mês; 27
polígonos; uma página, quatro consultas, três medidas

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Situação | Observação |
|---|---|---|
| I. Medalhão | ✅ | O app lê só o `sm-gastos`, que lê só a `gold_gastos`. Nenhuma tabela nova. |
| II. Ingestão idempotente | N/A | Sem ingestão. A malha do IBGE é um arquivo estático versionado, baixado por um script reexecutável. |
| III. Fabric versionado | ⚠️ exceção herdada | As medidas entram pelo ws-dev e pela Git integration, sem mexer em `workspace/` à mão ✅. O app continua publicado manualmente só no ws-dev, a mesma exceção justificada na 007 (Complexity Tracking). |
| IV. Nomenclatura | ✅ | Nenhum item novo no Fabric. As medidas seguem o padrão em português do modelo, na pasta "Página Maquete". Os arquivos do app seguem o padrão da 007 (`src/paginas/`, `src/consultas/`). |
| V. Qualidade verificável | ✅ | Nenhuma tabela nova. O teste de contrato cobre as consultas novas (FR-018), e a paridade é conferida contra consultas diretas (SC-001). |
| VI. Segredos | ✅ | Nada novo. O conector continua delegado, e a malha é pública. |
| VII. Custo zero e simplicidade | ✅ | Uma dependência gratuita. Sem backend novo. O `three` direto foi preferido ao `@react-three/fiber` (research R4). |
| Restrições: consumo por modelo e relatório | ⚠️ exceção herdada | O app é a mesma exceção da 007, restrita ao ws-dev. |
| Design system | ✅ | Tema DANPNHR do app (FR-015). |
| Fluxo | ✅ com ação | Abrir a issue da 008 no backlog e criar a branch `008-gastos-maquete` a partir de `dev` antes de implementar. Hoje o trabalho está na `007-gastos-app`, com alterações sem commit. |

**Pós-design (Phase 1)**: mantido. O design não criou item, tabela nem serviço novo. As três
medidas são aditivas, em pasta própria, e o relatório não as usa.

## Project Structure

### Documentation (this feature)

```text
specs/008-gastos-maquete/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # R1–R9
├── data-model.md        # dados recebidos, versionados e estado da tela
├── quickstart.md        # validação §1–§6
├── contracts/
│   ├── app-maquete.md                 # consultas e elementos da página
│   └── sm-gastos-medidas-maquete.md   # três medidas novas
├── checklists/requirements.md
├── evidencias/          # paridade, desempenho, captura e vídeo (na implementação)
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
apps/app-gastos-parlamentares/
├── package.json                      # + three
└── src/
    ├── App.tsx                       # + aba maquete, carregada com React.lazy
    ├── consultas/
    │   ├── consulta.ts               # PaginaDaConsulta + "maquete"
    │   └── maquete.ts                # maqueteUfMes, maqueteRegiaoMes, maqueteBrasilMes, maqueteTextos
    └── paginas/
        ├── paginas.ts                # + { id: "maquete", nome: "Brasil em maquete", origem }
        ├── Maquete.tsx               # página: estado, cartões, ranking, regiões, série, notas
        └── maquete/
            ├── MaqueteCena.tsx       # three: blocos, rótulos, partículas, dica, clique
            ├── dados.ts              # linhas das consultas -> índices por mês, UF e região (só escolha de linhas)
            ├── escala.ts             # cor pela variação, altura, texto alternativo
            ├── eventos.ts            # notas de evento
            └── malha-uf.json         # IBGE, 27 UFs

tools/app/
├── baixar_malha_uf.py               # baixa e prepara a malha (novo)
├── consultas_app.mjs                # aceita a página maquete
└── conferir_paridade.ps1            # ValidateSet + maquete; grava em specs/008-gastos-maquete/evidencias

tests/unit/
└── test_app_gastos.py               # lê os contratos da 007 e da 008; seção "Página \"Brasil em maquete\""

workspace/04-consumo/sm-gastos.SemanticModel/   # três medidas, só pela Git integration
```

**Structure Decision**: tudo dentro do app e do teste que já existem. A página segue o padrão das
páginas da 007 (`Pagina.tsx` mais os arquivos de apoio), com a parte 3D isolada em
`paginas/maquete/`, para a cena não depender do resto da página. Nenhum projeto novo.

## Phases

- **Phase 0 (feito)**: [research.md](research.md), com as medidas verificadas no modelo de dev, a
  biblioteca, a malha, a cor, a carga, a acessibilidade e os riscos.
- **Phase 1 (feito)**: [data-model.md](data-model.md), [contracts/](contracts/) e
  [quickstart.md](quickstart.md).
- **Ordem sugerida para as tarefas**:
  1. Medidas (§1).
  2. Malha e aba com a maquete estática (US1).
  3. Viabilidade no Fabric App (§2).
  4. Linha do tempo (US2).
  5. Apoio e interações (US3).
  6. Paridade, acessibilidade, desempenho e evidências.

## Complexity Tracking

| Violação | Por que é necessária | Alternativa mais simples rejeitada porque |
|---|---|---|
| App publicado manualmente só no ws-dev (Princípio III) | Herdada da 007: o item App não tem Git integration nem suporte no `fabric-cicd`, e a CLI não aceita service principal | Esperar suporte oficial deixaria a feature fora do prazo do Trial |
| Medidas novas no `sm-gastos` para uma página do app (o oposto da FR-003 da 007) | A FR-011 da 008 exige que todo número venha de medida, e o acumulado mês a mês e o gasto sem UF não existem | Calcular no app quebraria a FR-011 e daria números diferentes (contagem distinta e despesas sem UF, research R1) |
