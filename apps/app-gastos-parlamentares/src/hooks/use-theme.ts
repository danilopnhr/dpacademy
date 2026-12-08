//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { useEffect } from "react";

/**
 * Tema DANPNHR Dark Premium (feature 007, T009): tokens escuros fixos, como o relatório. O template seguia o
 * `data-appearance` do portal e a preferência do sistema; no portal escuro, o texto escuro do tema
 * ficava com pouco contraste (viabilidade, T002). Aqui a classe `dark` é retirada do `<html>` e não
 * volta, mesmo que o portal a ponha depois.
 */
export function useAppTheme() {
    useEffect(() => {
        const html = document.documentElement;
        html.classList.remove("dark");
        const observer = new MutationObserver(() => {
            if (html.classList.contains("dark")) html.classList.remove("dark");
        });
        observer.observe(html, { attributes: true, attributeFilter: ["class"] });
        return () => observer.disconnect();
    }, []);

    return { isDark: false, toggleTheme: () => {} };
}
