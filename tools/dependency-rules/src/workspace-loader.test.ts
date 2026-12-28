import { assert, describe, it } from "@effect/vitest";
import { Effect, FileSystem, Layer, Path } from "effect";
import { parseWorkspaceGlobs, WorkspaceLoader } from "./workspace-loader.ts";

const WORKSPACE_YAML = [
  "packages:",
  '  - "contracts/*"',
  "  - 'server/*/live'",
  "",
  "catalog:",
  '  effect: "4.2.2"',
].join("\n");

const FILES: Record<string, string> = {
  "/repo/pnpm-workspace.yaml": WORKSPACE_YAML,
  "/repo/contracts/schema/package.json": '{ "name": "@partyround/schema" }',
  "/repo/contracts/schema/src/index.ts": 'import { a } from "./a.ts";',
  "/repo/contracts/schema/src/view.svelte": "<script></script>",
  "/repo/contracts/schema/src/notes.md": "# not source",
  "/repo/contracts/schema/node_modules/x/index.ts": "export {};",
};

const DIRECTORIES: Record<string, ReadonlyArray<FileSystem.DirectoryEntry>> = {
  "/repo/contracts/schema": [
    { name: "package.json", type: "File" },
    { name: "src", type: "Directory" },
    { name: "node_modules", type: "Directory" },
  ],
  "/repo/contracts/schema/src": [
    { name: "index.ts", type: "File" },
    { name: "view.svelte", type: "File" },
    { name: "notes.md", type: "File" },
  ],
};

const MemoryFileSystem = FileSystem.layerNoop({
  readFileString: (path) => Effect.succeed(FILES[path] ?? ""),
  readDirectoryEntries: (path) => Effect.succeed(DIRECTORIES[path] ?? []),
  glob: (patterns) => {
    const patternList = Array.isArray(patterns) ? patterns : [patterns];
    const hasContracts = patternList.includes("contracts/*/package.json");
    return Effect.succeed(hasContracts ? ["contracts/schema/package.json"] : []);
  },
});

const TestLayer = WorkspaceLoader.layer.pipe(
  Layer.provide(Layer.mergeAll(MemoryFileSystem, Path.layer)),
);

describe("parseWorkspaceGlobs", () => {
  it("reads the package globs and stops at the next key", () => {
    assert.deepStrictEqual(parseWorkspaceGlobs(WORKSPACE_YAML), ["contracts/*", "server/*/live"]);
  });
});

describe("WorkspaceLoader", () => {
  it.effect("loads packages with their source files, skipping node_modules", () =>
    Effect.gen(function* () {
      const loader = yield* WorkspaceLoader;
      const workspace = yield* loader.load("/repo");
      const [schema] = workspace.packages;
      assert.strictEqual(workspace.packages.length, 1);
      assert.strictEqual(schema?.manifest.name, "@partyround/schema");
      assert.deepStrictEqual(
        schema?.sources.map((source) => source.path),
        ["contracts/schema/src/index.ts", "contracts/schema/src/view.svelte"],
      );
    }).pipe(Effect.provide(TestLayer)),
  );
});
