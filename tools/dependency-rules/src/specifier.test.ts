import { describe, expect, it } from "vitest";
import { classifyPackage } from "./package-class.ts";
import { resolveRelative } from "./rules.ts";
import { exportedSubpaths, isExported, isPlatformModule, subpathOf } from "./specifier.ts";
import { isTestFile } from "./test-files.ts";

describe("isPlatformModule", () => {
  it.each([
    "node:fs",
    "cloudflare:workers",
    "@cloudflare/workers-types",
    "svelte",
    "svelte/store",
    "@sveltejs/kit",
    "react",
    "react-dom/client",
    "react-native-reanimated",
    "expo-router",
    "@effect/platform-node",
    "@effect/sql-sqlite-do",
    "@effect/atom-react",
    "drizzle-orm/d1",
    "better-auth/plugins",
    "@better-auth/mcp",
  ])("treats %s as a platform module", (specifier) => {
    expect(isPlatformModule(specifier)).toBe(true);
  });

  it.each(["effect", "drizzle-orm", "drizzle-orm/sqlite-core", "svelte-sonner", "reactive"])(
    "leaves %s alone",
    (specifier) => {
      expect(isPlatformModule(specifier)).toBe(false);
    },
  );
});

describe("exports", () => {
  it("reads the subpaths of an exports field", () => {
    expect(exportedSubpaths(undefined)).toBeUndefined();
    expect(exportedSubpaths("./index.ts")).toEqual(["."]);
    expect(exportedSubpaths({ import: "./a.js", types: "./a.d.ts" })).toEqual(["."]);
    expect(exportedSubpaths({ ".": "./a.ts", "./x/*": "./x/*.ts" })).toEqual([".", "./x/*"]);
  });

  it("matches subpaths, with * standing for any string", () => {
    expect(subpathOf("@partyround/ui")).toBe(".");
    expect(subpathOf("@partyround/ui/forms/input")).toBe("./forms/input");
    expect(isExported("./forms/input", ["./*"])).toBe(true);
    expect(isExported("./domain/room.ts", ["./domain/*.ts"])).toBe(true);
    expect(isExported("./domain/room", ["./domain/*.ts"])).toBe(false);
    expect(isExported("./testing", ["."])).toBe(false);
  });
});

describe("classifyPackage", () => {
  it.each([
    ["contracts/protocol/api", { _tag: "Contract", kind: "protocol" }],
    ["contracts/tokens", { _tag: "Contract", kind: "tokens" }],
    ["server/db", { _tag: "ServerInfrastructure" }],
    ["server/room/contract", { _tag: "ServerFeature", feature: "room", part: "contract" }],
    ["server/room/live", { _tag: "ServerFeature", feature: "room", part: "implementation" }],
    ["server/auth", { _tag: "ServerFeature", feature: "auth", part: "implementation" }],
    ["client/display/games/quiz", { _tag: "Client" }],
    ["games/registry", { _tag: "Game", kind: "registry" }],
    ["games/quiz", { _tag: "Game", kind: "game" }],
    ["platforms/tvos/games/quiz", { _tag: "Platform", platform: "tvos" }],
    ["tools/dependency-rules", undefined],
  ])("classifies %s", (dir, expected) => {
    expect(classifyPackage(dir)).toEqual(expected);
  });
});

describe("isTestFile", () => {
  it.each([
    ["src/a.test.ts", true],
    ["src/host/room-host.test-support.ts", true],
    ["src/testing/index.ts", true],
    ["test-support/fakes.ts", true],
    ["src/testing.ts", false],
    ["src/a.ts", false],
  ])("%s is a test file: %s", (path, expected) => {
    expect(isTestFile(path)).toBe(expected);
  });
});

describe("resolveRelative", () => {
  it("resolves . and .. segments", () => {
    expect(resolveRelative("server/db/src", "../../x")).toBe("server/x");
    expect(resolveRelative("server/db/src", "./a/../b")).toBe("server/db/src/b");
  });
});
