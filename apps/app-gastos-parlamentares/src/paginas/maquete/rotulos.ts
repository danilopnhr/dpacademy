// Rótulos da maquete 3D sem sobreposição na tela (feature 008, T028).

/**
 * Afasta rótulos que se sobrepõem na tela: na ordem de importância, cada rótulo que encosta num já
 * colocado sobe até ficar livre. Usa a propriedade `translate`, que se soma ao `transform` que o
 * CSS2DRenderer reescreve a cada quadro. Lê todas as caixas de uma vez e só depois escreve.
 */
export function afastarRotulos(elementos: readonly HTMLDivElement[]): void {
    for (const el of elementos) el.style.translate = "";
    const caixas = elementos.map((el) => el.getBoundingClientRect());
    const colocadas: { left: number; right: number; top: number; bottom: number }[] = [];
    elementos.forEach((el, i) => {
        const r = caixas[i];
        let desvio = 0;
        for (let tentativa = 0; tentativa < colocadas.length; tentativa++) {
            const topo = r.top + desvio;
            const base = r.bottom + desvio;
            const choque = colocadas.find((c) => r.left < c.right && r.right > c.left && topo < c.bottom && base > c.top);
            if (!choque) break;
            desvio = choque.top - r.bottom - 3;
        }
        if (desvio !== 0) el.style.translate = `0 ${Math.round(desvio)}px`;
        colocadas.push({ left: r.left, right: r.right, top: r.top + desvio, bottom: r.bottom + desvio });
    });
}
