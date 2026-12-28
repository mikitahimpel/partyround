import { classifyPackage, type PackageClass } from "./package-class.ts";
import { codeOf, findImports, type ImportSite } from "./source-scan.ts";
import { isWorkspaceSpecifier, packageNameOf } from "./specifier.ts";
import { isTestFile } from "./test-files.ts";
import {
  DEPENDENCY_FIELDS,
  manifestPath,
  type DependencyField,
  type Workspace,
  type WorkspacePackage,
} from "./workspace.ts";

export interface ScannedFile {
  readonly path: string;
  readonly isTest: boolean;
  readonly code: string;
  readonly imports: ReadonlyArray<ImportSite>;
}

export interface ClassifiedPackage {
  readonly pkg: WorkspacePackage;
  readonly name: string;
  readonly packageClass: PackageClass | undefined;
  readonly files: ReadonlyArray<ScannedFile>;
}

export type EdgeOrigin =
  | { readonly _tag: "Manifest"; readonly field: DependencyField }
  | { readonly _tag: "Import"; readonly specifier: string; readonly isTest: boolean };

/** One place where a package depends on another workspace package. */
export interface Edge {
  readonly from: ClassifiedPackage;
  readonly to: ClassifiedPackage;
  readonly path: string;
  readonly line: number;
  readonly origin: EdgeOrigin;
}

export interface DependencyGraph {
  readonly packages: ReadonlyArray<ClassifiedPackage>;
  readonly byName: ReadonlyMap<string, ClassifiedPackage>;
  readonly edges: ReadonlyArray<Edge>;
}

const FIRST_LINE = 1;

const scanFile = (pkg: WorkspacePackage, path: string, text: string): ScannedFile => {
  const pathInPackage = path.slice(pkg.dir.length + 1);
  const code = codeOf(path, text);
  return { path, isTest: isTestFile(pathInPackage), code, imports: findImports(code) };
};

const classify = (pkg: WorkspacePackage): ClassifiedPackage => ({
  pkg,
  name: pkg.manifest.name,
  packageClass: classifyPackage(pkg.dir),
  files: pkg.sources.map((source) => scanFile(pkg, source.path, source.text)),
});

/** The line of package.json that declares `name` under `field`, or the first line. */
export const manifestLine = (text: string, field: DependencyField, name: string): number => {
  const lines = text.split("\n");
  const fieldIndex = lines.findIndex((line) => line.includes(`"${field}"`));
  const entryIndex = lines.findIndex(
    (line, index) => index > fieldIndex && line.includes(`"${name}"`),
  );
  return entryIndex === -1 ? FIRST_LINE : entryIndex + 1;
};

const manifestEdges = (
  from: ClassifiedPackage,
  byName: ReadonlyMap<string, ClassifiedPackage>,
): ReadonlyArray<Edge> =>
  DEPENDENCY_FIELDS.flatMap((field) => {
    const declared = Object.keys(from.pkg.manifest[field] ?? {});
    return declared.flatMap((name) => {
      const to = byName.get(name);
      if (to === undefined || to === from) {
        return [];
      }
      const line = manifestLine(from.pkg.manifestText, field, name);
      const origin: EdgeOrigin = { _tag: "Manifest", field };
      return [{ from, to, path: manifestPath(from.pkg), line, origin }];
    });
  });

// One edge per file and target keeps a file that imports a package ten times to one report.
const importEdges = (
  from: ClassifiedPackage,
  byName: ReadonlyMap<string, ClassifiedPackage>,
): ReadonlyArray<Edge> =>
  from.files.flatMap((file) => {
    const seen = new Set<string>();
    return file.imports.flatMap((site) => {
      const to = workspaceTarget(site.specifier, byName);
      if (to === undefined || to === from || seen.has(to.name)) {
        return [];
      }
      seen.add(to.name);
      const origin: EdgeOrigin = {
        _tag: "Import",
        specifier: site.specifier,
        isTest: file.isTest,
      };
      return [{ from, to, path: file.path, line: site.line, origin }];
    });
  });

export const workspaceTarget = (
  specifier: string,
  byName: ReadonlyMap<string, ClassifiedPackage>,
): ClassifiedPackage | undefined =>
  isWorkspaceSpecifier(specifier) ? byName.get(packageNameOf(specifier)) : undefined;

export const buildGraph = (workspace: Workspace): DependencyGraph => {
  const packages = workspace.packages.map(classify);
  const byName = new Map(packages.map((pkg) => [pkg.name, pkg]));
  const edges = packages.flatMap((from) => [
    ...manifestEdges(from, byName),
    ...importEdges(from, byName),
  ]);
  return { packages, byName, edges };
};
