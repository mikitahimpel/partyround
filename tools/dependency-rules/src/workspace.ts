import { Schema } from "effect";

const DependencyMap = Schema.Record(Schema.String, Schema.String);

export const PackageManifest = Schema.Struct({
  name: Schema.String,
  dependencies: Schema.optional(DependencyMap),
  devDependencies: Schema.optional(DependencyMap),
  peerDependencies: Schema.optional(DependencyMap),
  optionalDependencies: Schema.optional(DependencyMap),
  exports: Schema.optional(Schema.Unknown),
});

export type PackageManifest = typeof PackageManifest.Type;

export const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;

export type DependencyField = (typeof DEPENDENCY_FIELDS)[number];

/** A file of a package; `path` is `/`-separated and relative to the repository root. */
export interface SourceFile {
  readonly path: string;
  readonly text: string;
}

export interface WorkspacePackage {
  /** The package folder, `/`-separated and relative to the repository root. */
  readonly dir: string;
  readonly manifest: PackageManifest;
  /** The raw package.json, kept to point violations at the line that declares a dependency. */
  readonly manifestText: string;
  readonly sources: ReadonlyArray<SourceFile>;
}

export interface Workspace {
  readonly packages: ReadonlyArray<WorkspacePackage>;
}

export type RuleNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Violation {
  readonly path: string;
  readonly line: number;
  readonly rule: RuleNumber;
  readonly message: string;
}

export const manifestPath = (pkg: WorkspacePackage): string => `${pkg.dir}/package.json`;
