import { checkWorkspace } from "./rules.ts";
import type { PackageManifest, Violation, Workspace, WorkspacePackage } from "./workspace.ts";

export interface FixturePackage {
  readonly dir: string;
  readonly name: string;
  readonly dependencies?: ReadonlyArray<string>;
  readonly devDependencies?: ReadonlyArray<string>;
  readonly exports?: unknown;
  /** Files by path relative to the package folder. */
  readonly files?: Readonly<Record<string, string>>;
}

const DEFAULT_EXPORTS = { ".": "./src/index.ts" };

const workspaceRange = (names: ReadonlyArray<string> | undefined) =>
  names === undefined ? undefined : Object.fromEntries(names.map((name) => [name, "workspace:*"]));

const toPackage = (fixture: FixturePackage): WorkspacePackage => {
  const manifest: PackageManifest = {
    name: fixture.name,
    dependencies: workspaceRange(fixture.dependencies),
    devDependencies: workspaceRange(fixture.devDependencies),
    exports: "exports" in fixture ? fixture.exports : DEFAULT_EXPORTS,
  };
  const sources = Object.entries(fixture.files ?? {}).map(([path, text]) => ({
    path: `${fixture.dir}/${path}`,
    text,
  }));
  return { dir: fixture.dir, manifest, manifestText: JSON.stringify(manifest, null, 2), sources };
};

export const workspaceOf = (fixtures: ReadonlyArray<FixturePackage>): Workspace => ({
  packages: fixtures.map(toPackage),
});

/** The packages most fixtures build on: the shared schema and the game SDK. */
export const BASE_PACKAGES: ReadonlyArray<FixturePackage> = [
  { dir: "contracts/schema", name: "@partyround/schema" },
  {
    dir: "games/sdk",
    name: "@partyround/game-sdk",
    exports: { ".": "./a.ts", "./testing": "./b.ts" },
  },
];

export const violationsOf = (fixtures: ReadonlyArray<FixturePackage>): ReadonlyArray<Violation> =>
  checkWorkspace(workspaceOf([...BASE_PACKAGES, ...fixtures]));

export const rulesOf = (violations: ReadonlyArray<Violation>): ReadonlyArray<number> =>
  violations.map((violation) => violation.rule);
