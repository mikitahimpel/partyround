import { resolveComponent, type ModuleTexts } from "./component-resolver.ts";
import type { MarkupNode, SvelteFile } from "./svelte-file.ts";

/**
 * A surface is a raised card: the design system's `Section` (its `card` variant), `Card` and
 * `Surface`, an element marked `data-slot="surface"`, an element the file's own styles lift with
 * a card elevation or round and fill like a card, and any component whose markup starts with
 * one. One surface per level: a surface inside another reads as a card in a card.
 */

// The design-system components that draw a surface, by file.
const SURFACE_FILES = new Map<string, (node: MarkupNode) => boolean>([
  ["platforms/web/ui/src/section/section.svelte", (node) => isCardVariant(node)],
  ["platforms/web/ui/src/card/card.svelte", () => true],
  ["platforms/web/ui/src/surface/surface.svelte", () => true],
]);

const SURFACE_SLOTS = new Set(["surface", "card"]);
const SURFACE_ELEVATION = /var\(--(?:card-elevation(?:-hero)?|elevation-(?:surface|raised))\)/;
const SURFACE_RADIUS = /var\(--(?:card-radius(?:-hero)?|radius-(?:surface|hero))\)/;
const NO_FILL = /^(?:none|transparent|inherit|unset|initial)$/;

// A Section is a surface unless it says it is `plain` or `dashed`; a variant chosen at runtime
// isn't known here and is left out rather than guessed.
const isCardVariant = (node: MarkupNode): boolean => {
  if (!node.attributes.has("variant")) {
    return true;
  }
  return node.attributes.get("variant") === "card";
};

/** Class names the file's own styles turn into a surface. */
const surfaceClassesOf = (file: SvelteFile): ReadonlySet<string> => {
  const classes = new Set<string>();
  for (const rule of file.classRules) {
    const lifted = rule.declarations.some(
      (declaration) =>
        declaration.property === "box-shadow" && SURFACE_ELEVATION.test(declaration.value),
    );
    const rounded = rule.declarations.some(
      (declaration) =>
        declaration.property === "border-radius" && SURFACE_RADIUS.test(declaration.value),
    );
    const filled = rule.declarations.some(
      (declaration) =>
        (declaration.property === "background" || declaration.property === "background-color") &&
        !NO_FILL.test(declaration.value.trim()),
    );
    if (lifted || (rounded && filled)) {
      rule.classes.forEach((name) => classes.add(name));
    }
  }
  return classes;
};

export type Project = ReadonlyMap<string, SvelteFile>;

interface Context {
  readonly path: string;
  readonly file: SvelteFile;
  readonly surfaceClasses: ReadonlySet<string>;
  readonly surfaceComponents: ReadonlySet<string>;
  readonly texts: ModuleTexts;
}

const isSurface = (node: MarkupNode, context: Context): boolean => {
  const slot = node.attributes.get("data-slot");
  if (slot !== undefined && SURFACE_SLOTS.has(slot)) {
    return true;
  }
  if (node.classes.some((name) => context.surfaceClasses.has(name))) {
    return true;
  }
  if (!node.isComponent) {
    return false;
  }
  const target = resolveComponent(node.name, context.path, context.file.imports, context.texts);
  if (target === undefined) {
    return false;
  }
  const designSystem = SURFACE_FILES.get(target);
  if (designSystem !== undefined) {
    return designSystem(node);
  }
  return context.surfaceComponents.has(target);
};

/** Components whose markup starts with a surface, found by repeating until nothing changes. */
const surfaceComponentsOf = (project: Project, texts: ModuleTexts): ReadonlySet<string> => {
  const found = new Set<string>();
  const classes = new Map([...project].map(([path, file]) => [path, surfaceClassesOf(file)]));
  let changed = true;
  while (changed) {
    changed = false;
    for (const [path, file] of project) {
      if (found.has(path) || SURFACE_FILES.has(path)) {
        continue;
      }
      const context: Context = {
        path,
        file,
        surfaceClasses: classes.get(path)!,
        surfaceComponents: found,
        texts,
      };
      if (file.markup.some((node) => isSurface(node, context))) {
        found.add(path);
        changed = true;
      }
    }
  }
  return found;
};

export interface NestedSurface {
  readonly path: string;
  readonly start: number;
  readonly name: string;
}

/** Every surface written inside another surface in the same file's markup. */
export const findNestedSurfaces = (
  project: Project,
  texts: ModuleTexts,
): ReadonlyArray<NestedSurface> => {
  const surfaceComponents = surfaceComponentsOf(project, texts);
  return [...project].flatMap(([path, file]) => {
    const context: Context = {
      path,
      file,
      surfaceClasses: surfaceClassesOf(file),
      surfaceComponents,
      texts,
    };
    const nested: Array<NestedSurface> = [];
    const walk = (node: MarkupNode, insideSurface: boolean): void => {
      const surface = isSurface(node, context);
      if (surface && insideSurface) {
        nested.push({ path, start: node.start, name: node.name });
      }
      node.children.forEach((child) => walk(child, insideSurface || surface));
    };
    file.markup.forEach((node) => walk(node, false));
    return nested;
  });
};
