import { describe, test, expect } from "vitest";
import { readFileSync } from "node:fs";

describe("alchemy.run.ts", () => {
  const content = readFileSync(new URL("./alchemy.run.ts", import.meta.url), "utf-8");

  test("imports alchemy default and cloudflare resources", () => {
    expect(content).toContain('import alchemy from "alchemy"');
    expect(content).toContain('import { Worker, D1Database, R2Bucket } from "alchemy/cloudflare"');
  });

  test("initialises alchemy app with party-games scope", () => {
    expect(content).toContain('alchemy("party-games"');
  });

  test("creates a D1Database named party-games-db", () => {
    expect(content).toContain('D1Database("party-games-db")');
  });

  test("creates an R2Bucket named party-games-images", () => {
    expect(content).toContain('R2Bucket("party-games-images")');
  });

  test("creates a Worker named party-games with correct entry", () => {
    expect(content).toContain('Worker("party-games"');
    expect(content).toContain("./apps/server/src/worker.ts");
  });

  test("binds DB and IMAGES to the worker", () => {
    expect(content).toContain("bindings: { DB: db, IMAGES: images }");
  });

  test("configures ROOM_DO durable object", () => {
    expect(content).toContain('ROOM_DO: { className: "RoomDO" }');
  });

  test("calls app.finalize()", () => {
    expect(content).toContain("app.finalize()");
  });
});
