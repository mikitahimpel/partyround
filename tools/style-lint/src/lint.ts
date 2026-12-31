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

// Names that stay as they are in every language.
const BRAND_WORDS =
  /\b(?:PartyRound|Claude(?: Code)?|Anthropic|Google|Apple(?: TV)?|tvOS|iOS|MCP|JSON|URL|OK)\b/g;
// A word of three or more Latin letters left once brands, entities and template blocks are gone.
const LATIN_WORD = /[A-Za-z]{3,}/;

/** Whether a piece of markup copy is a hand-written word rather than a message or a symbol. */
export const isHardcodedCopy = (text: string): boolean =>
  LATIN_WORD.test(
    text
      .replace(/&[a-z]+;/g, "")
      .replace(BRAND_WORDS, "")
      // A code with a digit in it (a room or pairing code, "ABC234") is a sample value.
      .replace(/\b[A-Z0-9]*\d[A-Z0-9]*\b/g, ""),
  );

// Pages that show raw values or are only for developers.
const COPY_EXEMPT = /\/(?:routes\/dev|lib\/modules\/design-catalog)\/|\.test-wrapper\.svelte$/;

export interface Violation extends Finding {
  readonly path: string;
}

const isApp = (path: string): boolean => path.startsWith(`${APP_SOURCE}/`);

const declarationFindings = (
  source: string,
  declarations: ReadonlyArray<Declaration>,
  app: boolean,
): Array<Finding> =>
  declarations.flatMap((declaration) =>
    checkDeclaration(declaration.property, declaration.value, { isApp: app }).map((found) => ({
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
    if (app && !COPY_EXEMPT.test(path)) {
      for (const copy of file.copy.filter((piece) => isHardcodedCopy(piece.text))) {
        const detail = copy.text.trim().slice(0, 60);
        findings.push({ rule: "hardcoded-copy", line: lineAt(source, copy.start), detail });
      }
    }
    if (app) {
      for (const offset of file.nativeDialogs) {
        findings.push({
          rule: "native-dialog",
          line: lineAt(source, offset),
          detail: "native dialog",
        });
      }
    }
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
