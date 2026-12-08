//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import App from "@/App";
import { ComTema } from "@/test/com-tema";

describe("App", () => {
    it("renders without throwing", () => {
        expect(() => render(<App />, { wrapper: ComTema })).not.toThrow();
    });

    it("mounts content into the document", () => {
        render(<App />, { wrapper: ComTema });
        expect(document.body).not.toBeEmptyDOMElement();
    });
});
