import { APP_SOURCE, type ModuleTexts } from "./component-resolver.ts";
import { checkDeclaration, isForbiddenUtility, type Finding, type RuleId } from "./rules.ts";
import { findNestedSurfaces, type Project } from "./surfaces.ts";
import { lineAt, type Declaration } from "./svelte-file.ts";

/** Files that keep raw values on purpose, each with the reason. Shrink this list. */
export const EXEMPT: Readonly<Record<string, { reason: string; rules: ReadonlyArray<RuleId> }>> =
  (() => {
    const stageRules: ReadonlyArray<RuleId> = [
      "raw-spacing",
      "raw-size",
      "raw-radius",
      "raw-colour",
      "raw-shadow",
    ];
    // The TV screen is drawn on a fixed 1920×1080 stage and scaled as a whole, so its shapes
    // are measured in stage pixels, not in the app's rem-based tokens.
    const stage = { reason: "1080p stage pixels", rules: stageRules };
    const display = `${APP_SOURCE}/lib/modules/display`;
    return {
      [`${display}/kit/seat-chip.svelte`]: stage,
      [`${display}/kit/qr-plate.svelte`]: stage,
      [`${display}/kit/stage-card.svelte`]: stage,
      [`${display}/screens/lobby-stage.svelte`]: stage,
      [`${display}/browser/display-chrome.svelte`]: stage,
      [`${display}/screen/results-screen.svelte`]: stage,
      [`${display}/screen/deal.svelte`]: stage,
      [`${display}/screen/grid.svelte`]: stage,
      [`${display}/screen/person-card.svelte`]: stage,
      // Ink and edge drawn on top of any of the eight player colours, in both themes.
      "platforms/web/ui/src/avatar/player-avatar.svelte": {
        reason: "ink on player colours",
        rules: ["raw-colour"],
      },
      // The catalog prints raw values and primitive scales next to the tokens that hold them.
      [`${APP_SOURCE}/lib/modules/design-catalog/color-section.svelte`]: {
        reason: "shows raw values",
        rules: ["raw-colour"],
      },
      [`${APP_SOURCE}/lib/modules/design-catalog/shape-section.svelte`]: {
        reason: "shows the primitive scales",
        rules: ["primitive-radius", "raw-shadow"],
      },
    };
  })();

export interface Violation extends Finding {
  readonly path: string;
}

const isApp = (path: string): boolean => path.startsWith(`${APP_SOURCE}/`);

const HIDDEN_SIZES: ReadonlySet<RuleId> = new Set(["raw-size", "raw-spacing"]);

const declarationFindings = (
  source: string,
  declarations: ReadonlyArray<Declaration>,
  app: boolean,
): Array<Finding> =>
  declarations.flatMap((declaration) =>
    checkDeclaration(declaration.property, declaration.value, { isApp: app })
      // A visually-hidden box is 1px with a -1px margin by design; it is never seen.
      .filter((found) => !(declaration.visuallyHidden && HIDDEN_SIZES.has(found.rule)))
      .map((found) => ({
        ...found,
        line: lineAt(source, declaration.start),
      })),
  );

/** Every rule broken in the web app and the design system, before the baseline. */
export const lintProject = (
  project: Project,
  sources: ReadonlyMap<string, string>,
  texts: ModuleTexts,
): ReadonlyArray<Violation> => {
  const perFile = [...project].flatMap(([path, file]) => {
    const source = sources.get(path)!;
    const app = isApp(path);
    const ownClasses = new Set(file.classRules.flatMap((rule) => rule.classes));
    const findings: Array<Finding> = [
      ...declarationFindings(source, file.styles, app),
      ...declarationFindings(source, file.inlineStyles, app),
    ];
    if (app) {
      // A class the file styles itself is its own name, not a utility that looks like one.
      for (const use of file.classUses) {
        if (!ownClasses.has(use.name) && isForbiddenUtility(use.name)) {
          const line = lineAt(source, use.start);
          findings.push({ rule: "utility-class", line, detail: use.name });
        }
      }
    }
    return findings.map((finding) => ({ ...finding, path }));
  });
  const nested = findNestedSurfaces(project, texts)
    .filter((surface) => isApp(surface.path))
    .map((surface): Violation => ({
      path: surface.path,
      rule: "surface-in-surface",
      line: lineAt(sources.get(surface.path)!, surface.start),
      detail: `<${surface.name}> inside another surface`,
    }));
  return [...perFile, ...nested]
    .filter((violation) => !EXEMPT[violation.path]?.rules.includes(violation.rule))
    .sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
};
