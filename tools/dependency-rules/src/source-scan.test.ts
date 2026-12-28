import { describe, expect, it } from "vitest";
import { codeOf, findImports, findLayerComposition } from "./source-scan.ts";

const importsOf = (path: string, text: string) => findImports(codeOf(path, text));

describe("findImports", () => {
  it("finds static, re-exported, side-effect, dynamic and require imports with lines", () => {
    const text = [
      'import { a } from "a";',
      "import {",
      "  b,",
      '} from "b";',
      'export * from "c";',
      'import "d";',
      'const e = await import("e");',
      'const f = require("f");',
      'type G = typeof import("g");',
    ].join("\n");
    expect(importsOf("x.ts", text)).toEqual([
      { specifier: "a", line: 1 },
      { specifier: "b", line: 4 },
      { specifier: "c", line: 5 },
      { specifier: "d", line: 6 },
      { specifier: "e", line: 7 },
      { specifier: "f", line: 8 },
      { specifier: "g", line: 9 },
    ]);
  });

  it("ignores imports inside comments but not URLs inside strings", () => {
    const text = [
      'const url = "https://example.com";',
      '// import { a } from "a";',
      "/* import b from 'b';",
      '   import "c"; */',
      'import { d } from "d";',
    ].join("\n");
    expect(importsOf("x.ts", text)).toEqual([{ specifier: "d", line: 5 }]);
  });

  it("reads only the script blocks of a Svelte component", () => {
    const text = [
      '<script module lang="ts">',
      '  import { a } from "a";',
      "</script>",
      "<script>",
      '  import b from "./b.svelte";',
      "</script>",
      '<p>Pick one from "the list"</p>',
    ].join("\n");
    expect(importsOf("x.svelte", text)).toEqual([
      { specifier: "a", line: 2 },
      { specifier: "./b.svelte", line: 5 },
    ]);
  });
});

describe("findLayerComposition", () => {
  it("finds each composing call", () => {
    const code = [
      "const a = B.layer.pipe(Layer.provide(C.layer), Layer.provideMerge(D.layer));",
      "const e = Layer.merge(a, b);",
      "const f = Layer.mergeAll(a, b);",
      "const g = Layer.effect(G, make);",
    ].join("\n");
    expect(findLayerComposition(code)).toEqual([
      { call: "Layer.provide", line: 1 },
      { call: "Layer.provideMerge", line: 1 },
      { call: "Layer.merge", line: 2 },
      { call: "Layer.mergeAll", line: 3 },
    ]);
  });
});
