import { Context, Effect, FileSystem, Layer, Path, Schema } from "effect";
import { PackageManifest, type SourceFile, type WorkspacePackage } from "./workspace.ts";

export class WorkspaceLoadError extends Schema.TaggedError<WorkspaceLoadError>()(
  "WorkspaceLoadError",
  { message: Schema.String },
) {}

const WORKSPACE_FILE = "pnpm-workspace.yaml";
const MANIFEST_FILE = "package.json";
const SOURCE_EXTENSIONS = [".ts", ".tsx", ".svelte"];
// Dependencies, build output and generated native projects, none of them a package's own code.
const SKIPPED_DIRECTORIES = new Set(["node_modules", "dist", ".svelte-kit", "ios", ".expo"]);

const decodeManifest = Schema.decodeUnknownEffect(Schema.fromJsonString(PackageManifest));

const unquote = (value: string): string => value.replace(/^["']|["']$/g, "");

/** The globs under `packages:` in pnpm-workspace.yaml, read without a YAML parser. */
export const parseWorkspaceGlobs = (yaml: string): ReadonlyArray<string> => {
  const lines = yaml.split("\n");
  const start = lines.findIndex((line) => line.trimEnd() === "packages:");
  if (start === -1) {
    return [];
  }
  const block = lines.slice(start + 1);
  const end = block.findIndex((line) => line.trim() !== "" && !/^\s/.test(line));
  const entries = end === -1 ? block : block.slice(0, end);
  return entries
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => unquote(line.slice(2).trim()));
};

const isSourceFile = (name: string): boolean =>
  SOURCE_EXTENSIONS.some((extension) => name.endsWith(extension));

const toLoadError = (message: string) => (cause: unknown) =>
  new WorkspaceLoadError({ message: `${message}: ${String(cause)}` });

export class WorkspaceLoader extends Context.Service<WorkspaceLoader>()("WorkspaceLoader", {
  make: Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;

    const readText = (root: string, relative: string) =>
      fs
        .readFileString(path.join(root, relative))
        .pipe(Effect.mapError(toLoadError(`cannot read ${relative}`)));

    const packageDirs = Effect.fn("WorkspaceLoader.packageDirs")(function* (root: string) {
      const yaml = yield* readText(root, WORKSPACE_FILE);
      const patterns = parseWorkspaceGlobs(yaml).map((glob) => `${glob}/${MANIFEST_FILE}`);
      const manifests = yield* fs
        .glob(patterns, { root })
        .pipe(Effect.mapError(toLoadError("cannot list workspace packages")));
      return manifests.map((manifest) => manifest.slice(0, -`/${MANIFEST_FILE}`.length)).sort();
    });

    // Walks a package folder, leaving out skipped folders and the folders of nested packages.
    const sourcePaths = Effect.fn("WorkspaceLoader.sourcePaths")(function* (
      root: string,
      dir: string,
      otherPackages: ReadonlySet<string>,
    ): Effect.fn.Return<ReadonlyArray<string>, WorkspaceLoadError> {
      const entries = yield* fs
        .readDirectoryEntries(path.join(root, dir))
        .pipe(Effect.mapError(toLoadError(`cannot list ${dir}`)));
      const nested = yield* Effect.forEach(entries, (entry) => {
        const child = `${dir}/${entry.name}`;
        const isWalkedFolder =
          entry.type === "Directory" &&
          !SKIPPED_DIRECTORIES.has(entry.name) &&
          !otherPackages.has(child);
        if (isWalkedFolder) {
          return sourcePaths(root, child, otherPackages);
        }
        const isSource = entry.type === "File" && isSourceFile(entry.name);
        return Effect.succeed(isSource ? [child] : []);
      });
      return nested.flat().sort();
    });

    const loadPackage = Effect.fn("WorkspaceLoader.loadPackage")(function* (
      root: string,
      dir: string,
      otherPackages: ReadonlySet<string>,
    ) {
      const manifestText = yield* readText(root, `${dir}/${MANIFEST_FILE}`);
      const manifest = yield* decodeManifest(manifestText).pipe(
        Effect.mapError(toLoadError(`invalid ${dir}/${MANIFEST_FILE}`)),
      );
      const paths = yield* sourcePaths(root, dir, otherPackages);
      const sources = yield* Effect.forEach(paths, (sourcePath) =>
        readText(root, sourcePath).pipe(
          Effect.map((text): SourceFile => ({ path: sourcePath, text })),
        ),
      );
      const pkg: WorkspacePackage = { dir, manifest, manifestText, sources };
      return pkg;
    });

    const load = Effect.fn("WorkspaceLoader.load")(function* (root: string) {
      const dirs = yield* packageDirs(root);
      const allDirs = new Set(dirs);
      const packages = yield* Effect.forEach(dirs, (dir) => {
        const otherPackages = new Set([...allDirs].filter((other) => other !== dir));
        return loadPackage(root, dir, otherPackages);
      });
      return { packages };
    });

    return { load };
  }),
}) {
  static readonly layer = Layer.effect(WorkspaceLoader, WorkspaceLoader.make);
}
