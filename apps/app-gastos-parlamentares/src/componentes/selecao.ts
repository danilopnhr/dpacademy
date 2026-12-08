import type { InteractionEvent } from "@microsoft/fabric-visuals-core";

/**
 * Valores escolhidos numa lista suspensa (`DropdownSlicer`), a partir dos eventos dela: `null` quando
 * volta a "todos" (evento `clear`), lista vazia quando nada fica marcado.
 */
export function valoresDaSelecao(eventos: readonly InteractionEvent[]): string[] | null {
    const ultimo = eventos[eventos.length - 1];
    if (!ultimo || ultimo.action === "clear") return null;
    return ultimo.selections.flatMap((s) =>
        s.predicates.flatMap((p) =>
            p.type === "set" ? p.values.flatMap((v) => (v.kind === "value" ? [String(v.value)] : [])) : []));
}

