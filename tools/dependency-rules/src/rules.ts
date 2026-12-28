import {
  buildGraph,
  manifestLine,
  workspaceTarget,
  type ClassifiedPackage,
  type DependencyGraph,
  type Edge,
} from "./dependency-graph.ts";
import { describeClass, type PackageClass } from "./package-class.ts";
import { findLayerComposition } from "./source-scan.ts";
import {
  exportedSubpaths,
  isExported,
  isPlatformModule,
  isRelativeSpecifier,
  isWorkspaceSpecifier,
  packageNameOf,
  subpathOf,
} from "./specifier.ts";
import {
  DEPENDENCY_FIELDS,
  manifestPath,
  type RuleNumber,
  type Violation,
  type Workspace,
} from "./workspace.ts";

const TESTING_SUBPATH = "./testing";

type Side = "server" | "client";

const violationAt = (
  site: { readonly path: string; readonly line: number },
  rule: RuleNumber,
  message: string,
): Violation => ({ path: site.path, line: site.line, rule, message });

const edgeTarget = (edge: Edge): string =>
  `${edge.to.name} (${describeClass(edge.to.packageClass)})`;

const sideOf = (packageClass: PackageClass | undefined): Side | undefined => {
  switch (packageClass?._tag) {
    case "ServerInfrastructure":
    case "ServerFeature":
      return "server";
    case "Client":
      return "client";
    default:
      return undefined;
  }
};

// Rule 1 ------------------------------------------------------------------------------------

const contractMayDependOn = (
  from: Extract<PackageClass, { _tag: "Contract" }>,
  to: PackageClass | undefined,
): boolean => {
  if (from.kind === "tokens") {
    return false;
  }
  if (to?._tag === "Contract") {
    return true;
  }
  // The wire carries game content, so the protocol may name the games' schemas.
  return from.kind === "protocol" && to?._tag === "Game";
};

const checkContractDependencies = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.edges.flatMap((edge) => {
    const from = edge.from.packageClass;
    if (from?._tag !== "Contract" || contractMayDependOn(from, edge.to.packageClass)) {
      return [];
    }
    const message =
      from.kind === "tokens"
        ? `${edge.from.name} depends on no workspace package, found ${edgeTarget(edge)}`
        : `contract ${edge.from.name} depends only on contracts, found ${edgeTarget(edge)}`;
    return [violationAt(edge, 1, message)];
  });

const contractAdjacency = (graph: DependencyGraph): ReadonlyMap<string, ReadonlySet<string>> => {
  const adjacency = new Map<string, Set<string>>();
  for (const edge of graph.edges) {
    const isContractEdge =
      edge.from.packageClass?._tag === "Contract" && edge.to.packageClass?._tag === "Contract";
    if (!isContractEdge) {
      continue;
    }
    const targets = adjacency.get(edge.from.name) ?? new Set<string>();
    targets.add(edge.to.name);
    adjacency.set(edge.from.name, targets);
  }
  return adjacency;
};

const tracePath = (
  previous: ReadonlyMap<string, string>,
  start: string,
  goal: string,
): ReadonlyArray<string> => {
  const path = [goal];
  let current = goal;
  while (current !== start) {
    current = previous.get(current) ?? start;
    path.unshift(current);
  }
  return path;
};

/** A shortest path of package names from `start` to `goal`, or `undefined` when there is none. */
const findPath = (
  adjacency: ReadonlyMap<string, ReadonlySet<string>>,
  start: string,
  goal: string,
): ReadonlyArray<string> | undefined => {
  const previous = new Map<string, string>([[start, start]]);
  const queue = [start];
  for (const current of queue) {
    if (current === goal) {
      return tracePath(previous, start, goal);
    }
    for (const next of adjacency.get(current) ?? []) {
      if (!previous.has(next)) {
        previous.set(next, current);
        queue.push(next);
      }
    }
  }
  return undefined;
};

const checkContractCycles = (graph: DependencyGraph): ReadonlyArray<Violation> => {
  const adjacency = contractAdjacency(graph);
  const reported = new Set<string>();
  return graph.edges.flatMap((edge) => {
    const pair = `${edge.from.name} -> ${edge.to.name}`;
    const isContractEdge = adjacency.get(edge.from.name)?.has(edge.to.name) === true;
    if (!isContractEdge || reported.has(pair)) {
      return [];
    }
    const back = findPath(adjacency, edge.to.name, edge.from.name);
    if (back === undefined) {
      return [];
    }
    reported.add(pair);
    const cycle = [edge.from.name, ...back].join(" -> ");
    return [violationAt(edge, 1, `contracts form a cycle: ${cycle}`)];
  });
};

// Rule 2 ------------------------------------------------------------------------------------

const sideMayDependOn = (side: Side, to: PackageClass | undefined): boolean => {
  if (to?._tag === "Contract" || to?._tag === "Game") {
    return true;
  }
  return sideOf(to) === side;
};

const checkSideDependencies = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.edges.flatMap((edge) => {
    const side = sideOf(edge.from.packageClass);
    if (side === undefined || sideMayDependOn(side, edge.to.packageClass)) {
      return [];
    }
    const message =
      `${side} package ${edge.from.name} depends only on contracts, games and ${side} ` +
      `packages, found ${edgeTarget(edge)}`;
    return [violationAt(edge, 2, message)];
  });

type PlatformFree = { readonly label: string; readonly rule: RuleNumber };

// Contracts are declarations and games are pure, so neither touches a platform either; the
// rule number follows the package's own rule.
const platformFreeOf = (packageClass: PackageClass | undefined): PlatformFree | undefined => {
  const side = sideOf(packageClass);
  if (side !== undefined) return { label: side, rule: 2 };
  if (packageClass?._tag === "Game") return { label: "game", rule: 4 };
  if (packageClass?._tag === "Contract") return { label: "contract", rule: 1 };
  return undefined;
};

const checkPlatformModules = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.packages.flatMap((pkg) => {
    const platformFree = platformFreeOf(pkg.packageClass);
    if (platformFree === undefined) {
      return [];
    }
    return pkg.files
      .filter((file) => !file.isTest)
      .flatMap((file) =>
        file.imports
          .filter((site) => isPlatformModule(site.specifier))
          .map((site) => {
            const quoted = `"${site.specifier}"`;
            const message = `${platformFree.label} package ${pkg.name} imports platform module ${quoted}`;
            return violationAt({ path: file.path, line: site.line }, platformFree.rule, message);
          }),
      );
  });

// Rule 3 ------------------------------------------------------------------------------------

const ownFeature = (packageClass: PackageClass | undefined): string | undefined => {
  switch (packageClass?._tag) {
    case "ServerInfrastructure":
      return "db";
    case "ServerFeature":
      return packageClass.feature;
    default:
      return undefined;
  }
};

const isForeignImplementation = (feature: string, to: ClassifiedPackage | undefined): boolean => {
  const target = to?.packageClass;
  return (
    target?._tag === "ServerFeature" &&
    target.part === "implementation" &&
    target.feature !== feature
  );
};

const foreignImplementationMessage = (from: ClassifiedPackage, to: ClassifiedPackage): string => {
  const contractHint =
    to.packageClass?._tag === "ServerFeature"
      ? ` (use server/${to.packageClass.feature}/contract)`
      : "";
  return `${from.name} imports another feature's implementation ${to.name}${contractHint}`;
};

// Test-only manifest entries are left to the import check, which knows about `/testing`.
const RUNTIME_DEPENDENCY_FIELDS = DEPENDENCY_FIELDS.filter((field) => field !== "devDependencies");

const checkFeatureManifest = (pkg: ClassifiedPackage, feature: string, graph: DependencyGraph) =>
  RUNTIME_DEPENDENCY_FIELDS.flatMap((field) =>
    Object.keys(pkg.pkg.manifest[field] ?? {}).flatMap((name) => {
      const to = graph.byName.get(name);
      if (to === undefined || !isForeignImplementation(feature, to)) {
        return [];
      }
      const line = manifestLine(pkg.pkg.manifestText, field, name);
      const site = { path: manifestPath(pkg.pkg), line };
      return [violationAt(site, 3, foreignImplementationMessage(pkg, to))];
    }),
  );

const checkFeatureImports = (pkg: ClassifiedPackage, feature: string, graph: DependencyGraph) =>
  pkg.files.flatMap((file) =>
    file.imports.flatMap((site) => {
      const to = workspaceTarget(site.specifier, graph.byName);
      if (to === undefined || !isForeignImplementation(feature, to)) {
        return [];
      }
      const isTestingHelper = file.isTest && subpathOf(site.specifier) === TESTING_SUBPATH;
      if (isTestingHelper) {
        return [];
      }
      const location = { path: file.path, line: site.line };
      return [violationAt(location, 3, foreignImplementationMessage(pkg, to))];
    }),
  );

const checkFeatureIsolation = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.packages.flatMap((pkg) => {
    const feature = ownFeature(pkg.packageClass);
    if (feature === undefined) {
      return [];
    }
    return [
      ...checkFeatureManifest(pkg, feature, graph),
      ...checkFeatureImports(pkg, feature, graph),
    ];
  });

// Rule 4 ------------------------------------------------------------------------------------

const isSchemaContract = (to: PackageClass | undefined): boolean =>
  to?._tag === "Contract" && to.kind === "schema";

const gameMayDependOn = (
  from: Extract<PackageClass, { _tag: "Game" }>,
  to: PackageClass | undefined,
): boolean => {
  if (isSchemaContract(to)) {
    return true;
  }
  switch (from.kind) {
    case "sdk":
      return false;
    case "game":
      return to?._tag === "Game" && to.kind === "sdk";
    case "registry":
      return to?._tag === "Game";
  }
};

const GAME_ALLOWED: Record<Extract<PackageClass, { _tag: "Game" }>["kind"], string> = {
  sdk: "contracts/schema",
  game: "games/sdk and contracts/schema",
  registry: "games and contracts/schema",
};

const checkGameDependencies = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.edges.flatMap((edge) => {
    const from = edge.from.packageClass;
    if (from?._tag !== "Game" || gameMayDependOn(from, edge.to.packageClass)) {
      return [];
    }
    const message =
      `${edge.from.name} depends only on ${GAME_ALLOWED[from.kind]}, ` +
      `found ${edgeTarget(edge)}`;
    return [violationAt(edge, 4, message)];
  });

// Rule 5 ------------------------------------------------------------------------------------

const checkPlatformIsolation = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.edges.flatMap((edge) => {
    const from = edge.from.packageClass;
    const to = edge.to.packageClass;
    const crossesPlatforms =
      from?._tag === "Platform" && to?._tag === "Platform" && from.platform !== to.platform;
    if (!crossesPlatforms) {
      return [];
    }
    const message = `${edge.from.name} may not depend on another platform's ${edgeTarget(edge)}`;
    return [violationAt(edge, 5, message)];
  });

// Rule 6 ------------------------------------------------------------------------------------

// Client atom runtimes carry default layers that the platforms override, so client composes too.
const COMPOSITION_FREE: ReadonlySet<PackageClass["_tag"]> = new Set([
  "Contract",
  "ServerInfrastructure",
  "ServerFeature",
  "Game",
]);

const checkLayerComposition = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.packages.flatMap((pkg) => {
    const tag = pkg.packageClass?._tag;
    if (tag === undefined || !COMPOSITION_FREE.has(tag)) {
      return [];
    }
    return pkg.files
      .filter((file) => !file.isTest)
      .flatMap((file) =>
        findLayerComposition(file.code).map((site) => {
          const message =
            `${pkg.name} composes layers with ${site.call}; ` +
            `only platforms compose, at the entry point`;
          return violationAt({ path: file.path, line: site.line }, 6, message);
        }),
      );
  });

// Rule 7 ------------------------------------------------------------------------------------

/** Resolves a relative specifier against a folder, both `/`-separated and repo-relative. */
export const resolveRelative = (fromDir: string, specifier: string): string => {
  const segments = fromDir === "" ? [] : fromDir.split("/");
  for (const segment of specifier.split("/")) {
    if (segment === "..") {
      segments.pop();
    } else if (segment !== "." && segment !== "") {
      segments.push(segment);
    }
  }
  return segments.join("/");
};

const directoryOf = (path: string): string => path.split("/").slice(0, -1).join("/");

const isDeclared = (pkg: ClassifiedPackage, name: string): boolean =>
  DEPENDENCY_FIELDS.some((field) => Object.hasOwn(pkg.pkg.manifest[field] ?? {}, name));

const checkWorkspaceImport = (
  pkg: ClassifiedPackage,
  specifier: string,
  graph: DependencyGraph,
): ReadonlyArray<string> => {
  const name = packageNameOf(specifier);
  const target = graph.byName.get(name);
  if (target === undefined) {
    return [`"${specifier}" names no workspace package`];
  }
  const problems: Array<string> = [];
  const exportKeys = exportedSubpaths(target.pkg.manifest.exports);
  const subpath = subpathOf(specifier);
  if (exportKeys === undefined) {
    problems.push(`"${specifier}": ${name} has no exports map`);
  } else if (!isExported(subpath, exportKeys)) {
    problems.push(`"${specifier}": ${name} does not export "${subpath}"`);
  }
  if (target !== pkg && !isDeclared(pkg, name)) {
    problems.push(`"${specifier}": ${name} is not declared in ${manifestPath(pkg.pkg)}`);
  }
  return problems;
};

const checkRelativeImport = (
  pkg: ClassifiedPackage,
  filePath: string,
  specifier: string,
): ReadonlyArray<string> => {
  const resolved = resolveRelative(directoryOf(filePath), specifier);
  const staysInside = resolved === pkg.pkg.dir || resolved.startsWith(`${pkg.pkg.dir}/`);
  return staysInside ? [] : [`"${specifier}" leaves ${pkg.pkg.dir}; import its package instead`];
};

const surfaceProblems = (
  pkg: ClassifiedPackage,
  filePath: string,
  specifier: string,
  graph: DependencyGraph,
): ReadonlyArray<string> => {
  if (isWorkspaceSpecifier(specifier)) {
    return checkWorkspaceImport(pkg, specifier, graph);
  }
  if (isRelativeSpecifier(specifier)) {
    return checkRelativeImport(pkg, filePath, specifier);
  }
  return [];
};

const checkSurface = (graph: DependencyGraph): ReadonlyArray<Violation> =>
  graph.packages.flatMap((pkg) =>
    pkg.files.flatMap((file) =>
      file.imports.flatMap((site) =>
        surfaceProblems(pkg, file.path, site.specifier, graph).map((problem) =>
          violationAt({ path: file.path, line: site.line }, 7, problem),
        ),
      ),
    ),
  );

// -------------------------------------------------------------------------------------------

const CHECKS: ReadonlyArray<(graph: DependencyGraph) => ReadonlyArray<Violation>> = [
  checkContractDependencies,
  checkContractCycles,
  checkSideDependencies,
  checkPlatformModules,
  checkFeatureIsolation,
  checkGameDependencies,
  checkPlatformIsolation,
  checkLayerComposition,
  checkSurface,
];

const byLocation = (left: Violation, right: Violation): number =>
  left.path.localeCompare(right.path) || left.line - right.line || left.rule - right.rule;

export const checkWorkspace = (workspace: Workspace): ReadonlyArray<Violation> => {
  const graph = buildGraph(workspace);
  const violations = CHECKS.flatMap((check) => check(graph));
  return violations.toSorted(byLocation);
};
