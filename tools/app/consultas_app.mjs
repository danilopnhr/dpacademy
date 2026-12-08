// Lista as consultas do app-gastos-parlamentares com o DAX que o app executa (feature 007, T012).
//
// Uso: node tools/app/consultas_app.mjs <pagina|todas> [arquivo-json-com-filtros]
//   O arquivo de filtros tem { "'Tabela'[Coluna]": ["valor", ...] }, como os filtros da página.
//   Cada consulta recebe só os filtros que declara (filtrosDeclarados), como no app.
// Saída: JSON com [{ nome, pagina, dax, filtros }] em stdout.
//
// Requer Node 22.18+ ou 24+, que carrega .ts removendo os tipos. Lê as constantes exportadas de
// apps/app-gastos-parlamentares/src/consultas/*.ts e monta o DAX com src/consultas/filtros.ts,
// os mesmos arquivos do app.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const pasta = join(raiz, "apps/app-gastos-parlamentares/src/consultas");
const QUE_NAO_SAO_CONSULTAS = new Set(["cliente.ts", "filtros.ts", "consulta.ts"]);

const [pagina = "todas", arquivoDeFiltros] = process.argv.slice(2);
const valores = arquivoDeFiltros ? JSON.parse(readFileSync(arquivoDeFiltros, "utf8").replace(/^﻿/, "")) : {};

const { aplicarFiltros, filtrosDeclarados } = await import(pathToFileURL(join(pasta, "filtros.ts")).href);

const consultas = [];
for (const arquivo of readdirSync(pasta).sort()) {
    if (!arquivo.endsWith(".ts") || arquivo.endsWith(".spec.ts") || QUE_NAO_SAO_CONSULTAS.has(arquivo)) continue;
    const modulo = await import(pathToFileURL(join(pasta, arquivo)).href);
    for (const [constante, valor] of Object.entries(modulo)) {
        if (!valor || typeof valor !== "object" || typeof valor.dax !== "string") continue;
        if (valor.nome !== constante) throw new Error(`${arquivo}: constante ${constante} com nome ${valor.nome}`);
        if (pagina !== "todas" && valor.pagina !== pagina) continue;
        const filtros = filtrosDeclarados(valor, valores);
        consultas.push({ nome: valor.nome, pagina: valor.pagina, dax: aplicarFiltros(valor, filtros), filtros });
    }
}

process.stdout.write(JSON.stringify(consultas));
