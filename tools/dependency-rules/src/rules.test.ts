import { describe, expect, it } from "vitest";
import {
  rulesOf,
  violationsOf,
  workspaceOf,
  type FixturePackage,
} from "./fixtures.test-support.ts";
import { checkWorkspace } from "./rules.ts";

const SCHEMA = "@partyround/schema";
const SDK = "@partyround/game-sdk";

const importing = (...specifiers: ReadonlyArray<string>): string =>
  specifiers.map((specifier) => `import { x } from "${specifier}";`).join("\n");

describe("rule 1: contracts", () => {
  it("lets a contract depend on another contract", () => {
    const violations = violationsOf([
      {
        dir: "contracts/protocol/api",
        name: "@partyround/protocol",
        dependencies: [SCHEMA],
        files: { "src/index.ts": importing(SCHEMA) },
      },
    ]);
    expect(violations).toEqual([]);
  });

  it("rejects a contract that depends on a server package", () => {
    const violations = violationsOf([
      { dir: "server/db", name: "@partyround/server-db" },
      {
        dir: "contracts/protocol/api",
        name: "@partyround/protocol",
        dependencies: ["@partyround/server-db"],
        files: { "src/index.ts": importing("@partyround/server-db") },
      },
    ]);
    expect(violations).toMatchObject([
      { path: "contracts/protocol/api/package.json", line: 4, rule: 1 },
      { path: "contracts/protocol/api/src/index.ts", line: 1, rule: 1 },
    ]);
  });

  it("lets the protocol name a game's schemas, but not another contract", () => {
    const game = { dir: "games/quiz", name: "@partyround/game-quiz" };
    const fromProtocol = violationsOf([
      game,
      {
        dir: "contracts/protocol/api",
        name: "@partyround/protocol",
        dependencies: ["@partyround/game-quiz"],
      },
    ]);
    expect(fromProtocol).toEqual([]);
    const fromSchema = violationsOf([
      game,
      {
        dir: "contracts/other",
        name: "@partyround/other",
        dependencies: ["@partyround/game-quiz"],
      },
    ]);
    expect(rulesOf(fromSchema)).toEqual([1]);
  });

  it("keeps the tokens free of every workspace package", () => {
    const violations = violationsOf([
      { dir: "contracts/tokens", name: "@partyround/tokens", dependencies: [SCHEMA] },
    ]);
    expect(violations).toMatchObject([
      { rule: 1, message: expect.stringContaining("no workspace") },
    ]);
  });

  it("reports a cycle between contracts", () => {
    const violations = violationsOf([
      { dir: "contracts/a", name: "@partyround/a", dependencies: ["@partyround/b"] },
      { dir: "contracts/b", name: "@partyround/b", dependencies: ["@partyround/a"] },
    ]);
    expect(violations.map((violation) => violation.message)).toEqual([
      "contracts form a cycle: @partyround/a -> @partyround/b -> @partyround/a",
      "contracts form a cycle: @partyround/b -> @partyround/a -> @partyround/b",
    ]);
  });
});

describe("rule 2: server and client", () => {
  const client: FixturePackage = { dir: "client/session", name: "@partyround/client-session" };
  const server: FixturePackage = { dir: "server/db", name: "@partyround/server-db" };

  it("lets server and client take contracts, games and their own side", () => {
    const violations = violationsOf([
      server,
      client,
      {
        dir: "server/room/live",
        name: "@partyround/server-room",
        dependencies: [SCHEMA, SDK, "@partyround/server-db"],
      },
      {
        dir: "client/display/model",
        name: "@partyround/display-model",
        dependencies: [SCHEMA, SDK, "@partyround/client-session"],
      },
    ]);
    expect(violations).toEqual([]);
  });

  it("keeps server and client apart", () => {
    const violations = violationsOf([
      { ...server, dependencies: ["@partyround/client-session"] },
      { ...client, dependencies: ["@partyround/server-db"] },
    ]);
    expect(rulesOf(violations)).toEqual([2, 2]);
  });

  it("rejects a platform package as a dependency", () => {
    const violations = violationsOf([
      { dir: "platforms/web/ui", name: "@partyround/ui" },
      { ...client, dependencies: ["@partyround/ui"] },
    ]);
    expect(rulesOf(violations)).toEqual([2]);
  });

  it("rejects platform modules in source, but not in test files", () => {
    const platformImports = importing("node:fs", "svelte/store", "@effect/platform-node", "react");
    const violations = violationsOf([
      {
        ...client,
        files: {
          "src/index.ts": `${platformImports}\nimport { Effect } from "effect";`,
          "src/index.test.ts": platformImports,
          "src/testing/fakes.ts": platformImports,
          "src/room.test-support.ts": platformImports,
        },
      },
    ]);
    expect(violations.map((violation) => [violation.line, violation.rule])).toEqual([
      [1, 2],
      [2, 2],
      [3, 2],
      [4, 2],
    ]);
  });

  it("reads the script of a Svelte component and skips comments", () => {
    const component = [
      '<script lang="ts">',
      '  // import { a } from "node:fs";',
      '  import { onMount } from "svelte";',
      "</script>",
      '<p>import x from "react"</p>',
    ].join("\n");
    const violations = violationsOf([{ ...client, files: { "src/view.svelte": component } }]);
    expect(violations).toMatchObject([{ line: 3, rule: 2 }]);
  });
});

describe("rule 3: feature isolation", () => {
  const features: ReadonlyArray<FixturePackage> = [
    { dir: "server/db", name: "@partyround/server-db" },
    { dir: "server/room/contract", name: "@partyround/server-room-contract" },
    {
      dir: "server/room/live",
      name: "@partyround/server-room",
      exports: { ".": "./a.ts", "./testing": "./b.ts" },
    },
    { dir: "server/auth", name: "@partyround/server-auth" },
  ];

  it("lets a feature use another feature's contract and the database", () => {
    const deps = ["@partyround/server-room-contract", "@partyround/server-db"];
    const violations = violationsOf([
      ...features,
      {
        dir: "server/library/live",
        name: "@partyround/server-library",
        dependencies: deps,
        files: { "src/index.ts": importing(...deps) },
      },
    ]);
    expect(violations).toEqual([]);
  });

  it("rejects another feature's implementation, live or single-package", () => {
    const deps = ["@partyround/server-room", "@partyround/server-auth"];
    const violations = violationsOf([
      ...features,
      {
        dir: "server/library/live",
        name: "@partyround/server-library",
        dependencies: deps,
        files: { "src/index.ts": importing(...deps) },
      },
    ]);
    expect(violations.filter((violation) => violation.rule === 3)).toHaveLength(4);
  });

  it("lets a feature's own parts depend on each other", () => {
    const violations = violationsOf([
      ...features.slice(0, 2),
      {
        dir: "server/room/live",
        name: "@partyround/server-room",
        dependencies: ["@partyround/server-room-contract"],
      },
    ]);
    expect(violations).toEqual([]);
  });

  it("lets a test file import another feature's /testing export only", () => {
    const violations = violationsOf([
      ...features,
      {
        dir: "server/library/live",
        name: "@partyround/server-library",
        devDependencies: ["@partyround/server-room"],
        files: {
          "src/plan.test.ts": importing("@partyround/server-room/testing"),
          "src/other.test.ts": importing("@partyround/server-room"),
          "src/plan.ts": importing("@partyround/server-room/testing"),
        },
      },
    ]);
    expect(violations).toMatchObject([
      { path: "server/library/live/src/other.test.ts", rule: 3 },
      { path: "server/library/live/src/plan.ts", rule: 3 },
    ]);
  });
});

describe("rule 4: games", () => {
  const registry = { dir: "games/registry", name: "@partyround/games" };
  const quiz = { dir: "games/quiz", name: "@partyround/game-quiz" };

  it("lets a game take the SDK and the schema, and the registry take games", () => {
    const violations = violationsOf([
      { ...quiz, dependencies: [SDK, SCHEMA] },
      { ...registry, dependencies: ["@partyround/game-quiz", SDK, SCHEMA] },
    ]);
    expect(violations).toEqual([]);
  });

  it("rejects a game that depends on another game or on the registry", () => {
    const violations = violationsOf([
      registry,
      quiz,
      {
        dir: "games/signal",
        name: "@partyround/game-signal",
        dependencies: ["@partyround/game-quiz", "@partyround/games"],
      },
    ]);
    expect(rulesOf(violations)).toEqual([4, 4]);
  });

  it("keeps games pure: no platform modules outside tests", () => {
    const violations = violationsOf([
      {
        ...quiz,
        dependencies: [SDK, SCHEMA],
        files: { "src/index.ts": importing("node:fs"), "src/index.test.ts": importing("node:fs") },
      },
    ]);
    expect(violations).toMatchObject([{ rule: 4, line: 1 }]);
  });

  it("keeps the SDK on the schema alone", () => {
    const sdk = {
      dir: "games/sdk",
      name: SDK,
      dependencies: [SCHEMA, "@partyround/protocol"],
    };
    const violations = checkWorkspace(
      workspaceOf([
        { dir: "contracts/schema", name: SCHEMA },
        { dir: "contracts/protocol/api", name: "@partyround/protocol" },
        sdk,
      ]),
    );
    expect(violations).toMatchObject([{ rule: 4, message: expect.stringContaining("protocol") }]);
  });
});

describe("rule 5: platforms", () => {
  it("lets a platform take anything but another platform", () => {
    const violations = violationsOf([
      { dir: "server/db", name: "@partyround/server-db" },
      { dir: "platforms/web/ui", name: "@partyround/ui" },
      { dir: "platforms/tvos/ui", name: "@partyround/tvos-ui" },
      {
        dir: "platforms/web/app",
        name: "@partyround/web",
        dependencies: ["@partyround/server-db", "@partyround/ui", "@partyround/tvos-ui"],
      },
    ]);
    expect(violations).toMatchObject([{ rule: 5, message: expect.stringContaining("tvos-ui") }]);
  });
});

describe("rule 6: layer composition", () => {
  const composing = [
    "export const layer = A.layer.pipe(Layer.provide(B.layer));",
    "export const all = Layer.mergeAll(A.layer, B.layer);",
    "// Layer.merge(a, b) in a comment",
  ].join("\n");

  it("rejects composition in server, contracts and games, outside tests", () => {
    const violations = violationsOf([
      { dir: "server/db", name: "@partyround/server-db", files: { "src/a.ts": composing } },
      { dir: "games/quiz", name: "@partyround/game-quiz", files: { "src/a.ts": composing } },
      {
        dir: "contracts/protocol/api",
        name: "@partyround/protocol",
        files: { "src/a.ts": composing, "src/a.test.ts": composing },
      },
    ]);
    expect(rulesOf(violations)).toEqual([6, 6, 6, 6, 6, 6]);
  });

  it("lets client and platforms compose", () => {
    const violations = violationsOf([
      { dir: "client/session", name: "@partyround/c", files: { "src/a.ts": composing } },
      { dir: "platforms/web/app", name: "@partyround/w", files: { "src/a.ts": composing } },
    ]);
    expect(violations).toEqual([]);
  });
});

describe("rule 7: package surface", () => {
  const ui: FixturePackage = {
    dir: "platforms/web/ui",
    name: "@partyround/ui",
    exports: { "./*": "./src/*.ts", "./foundation.css": "./src/foundation.css" },
  };

  it("accepts imports that match the exports map, patterns included", () => {
    const specifiers = [
      "@partyround/ui/button",
      "@partyround/ui/forms/input",
      SDK,
      `${SDK}/testing`,
    ];
    const violations = violationsOf([
      ui,
      {
        dir: "platforms/web/app",
        name: "@partyround/web",
        dependencies: ["@partyround/ui", SDK],
        exports: undefined,
        files: { "src/a.ts": importing(...specifiers) },
      },
    ]);
    expect(violations).toEqual([]);
  });

  it("rejects subpaths that are not exported", () => {
    const violations = violationsOf([
      ui,
      {
        dir: "platforms/web/app",
        name: "@partyround/web",
        dependencies: ["@partyround/ui", SDK],
        files: { "src/a.ts": importing("@partyround/ui", `${SDK}/src/internal`) },
      },
    ]);
    expect(violations).toMatchObject([
      { line: 1, rule: 7, message: expect.stringContaining('does not export "."') },
      { line: 2, rule: 7, message: expect.stringContaining('does not export "./src/internal"') },
    ]);
  });

  it("rejects imports of a package without exports and of unknown packages", () => {
    const violations = violationsOf([
      { dir: "platforms/web/app", name: "@partyround/web", exports: undefined },
      {
        dir: "platforms/web/ui",
        name: "@partyround/ui",
        dependencies: ["@partyround/web"],
        files: { "src/a.ts": importing("@partyround/web", "@partyround/gone") },
      },
    ]);
    expect(violations.map((violation) => violation.message)).toEqual([
      '"@partyround/web": @partyround/web has no exports map',
      '"@partyround/gone" names no workspace package',
    ]);
  });

  it("rejects relative imports that leave the package", () => {
    const violations = violationsOf([
      {
        dir: "server/db",
        name: "@partyround/server-db",
        files: {
          "src/a/b.ts": importing("../c", "../../package.json", "./d"),
          "src/e.test.ts": importing("../../test-support/fakes"),
        },
      },
    ]);
    expect(violations).toMatchObject([{ path: "server/db/src/e.test.ts", rule: 7 }]);
  });

  it("requires every imported workspace package to be declared, dev ones for tests", () => {
    const violations = violationsOf([
      {
        dir: "client/session",
        name: "@partyround/client-session",
        devDependencies: [SDK],
        files: {
          "src/a.ts": importing(SCHEMA, "@partyround/client-session"),
          "src/a.test.ts": importing(`${SDK}/testing`),
        },
      },
    ]);
    expect(violations).toMatchObject([
      {
        path: "client/session/src/a.ts",
        line: 1,
        rule: 7,
        message: expect.stringContaining("not declared"),
      },
    ]);
  });
});
