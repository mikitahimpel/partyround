import { parse } from "svelte/compiler";

/** The parts of a Svelte file the rules read, with offsets into its source. */
export interface Declaration {
  readonly property: string;
  readonly value: string;
  readonly start: number;
}

export interface ClassUse {
  readonly name: string;
  readonly start: number;
}

/** One element or component in the markup, with its nesting kept. */
export interface MarkupNode {
  /** `div`, `Section`, `Card.Root`, `svelte:element`. */
  readonly name: string;
  readonly isComponent: boolean;
  /** Attributes with a static value; a dynamic one maps to `undefined`. */
  readonly attributes: ReadonlyMap<string, string | undefined>;
  readonly classes: ReadonlyArray<string>;
  readonly start: number;
  readonly children: ReadonlyArray<MarkupNode>;
}

export interface ImportedName {
  readonly local: string;
  /** The exported name, `default` for a default import, `*` for a namespace import. */
  readonly imported: string;
  readonly source: string;
}

/** Words written into the markup itself: a text node or a copy attribute's static value. */
export interface Copy {
  readonly text: string;
  readonly start: number;
}

export interface SvelteFile {
  readonly styles: ReadonlyArray<Declaration>;
  /** Rules of the file's own <style>, as the class names a selector ends on. */
  readonly classRules: ReadonlyArray<{
    readonly classes: ReadonlyArray<string>;
    readonly declarations: ReadonlyArray<Declaration>;
  }>;
  readonly inlineStyles: ReadonlyArray<Declaration>;
  readonly classUses: ReadonlyArray<ClassUse>;
  readonly markup: ReadonlyArray<MarkupNode>;
  readonly imports: ReadonlyArray<ImportedName>;
  readonly copy: ReadonlyArray<Copy>;
  /** Offsets of `confirm(`, `alert(` and `prompt(` calls in the component's scripts. */
  readonly nativeDialogs: ReadonlyArray<number>;
}

// The compiler's AST is walked generically: its node types change between Svelte minors, and the
// rules need only a few fields.
type AstNode = { readonly type: string; readonly start: number; readonly [key: string]: unknown };

const isNode = (value: unknown): value is AstNode =>
  typeof value === "object" && value !== null && typeof (value as AstNode).type === "string";

const nodesIn = (value: unknown): ReadonlyArray<AstNode> =>
  Array.isArray(value) ? value.filter(isNode) : [];

const ELEMENT_TYPES = new Set([
  "RegularElement",
  "Component",
  "SvelteElement",
  "SvelteComponent",
  "SvelteSelf",
]);

// Blocks hold markup in these fields: `{#if}` in consequent/alternate, `{#each}` in body and
// fallback, `{#await}` in pending/then/catch, `{#key}` and `{#snippet}` in body.
const BLOCK_FIELDS = ["fragment", "consequent", "alternate", "body", "fallback", "pending", "then"];

const fragmentChildren = (node: AstNode): ReadonlyArray<AstNode> => {
  const fields = [...BLOCK_FIELDS, "catch"];
  return fields.flatMap((field) => {
    const value = node[field];
    if (!isNode(value)) {
      return [];
    }
    return nodesIn(value["nodes"]);
  });
};

const staticText = (value: unknown): string | undefined => {
  if (value === true) {
    return "";
  }
  const parts = nodesIn(value);
  if (parts.length === 0 || parts.some((part) => part.type !== "Text")) {
    return undefined;
  }
  return parts.map((part) => String(part["data"])).join("");
};

const STRING_IN_EXPRESSION = /"([^"]*)"|'([^']*)'|`([^`$]*)`/g;

/** Class names written in a class attribute, its static text and its string literals. */
const classNamesOf = (attribute: AstNode, source: string): Array<ClassUse> => {
  return nodesIn(attribute["value"]).flatMap((part) => {
    const text =
      part.type === "Text"
        ? String(part["data"])
        : [...source.slice(part.start, Number(part["end"])).matchAll(STRING_IN_EXPRESSION)]
            .map((match) => match[1] ?? match[2] ?? match[3] ?? "")
            .join(" ");
    return text
      .split(/\s+/)
      .filter((name) => name !== "")
      .map((name) => ({ name, start: part.start }));
  });
};

const parseInlineStyle = (text: string, start: number): Array<Declaration> =>
  text
    .split(";")
    .map((chunk) => chunk.split(":"))
    .filter((pair) => pair.length >= 2 && pair[0]!.trim() !== "")
    .map((pair) => ({ property: pair[0]!.trim(), value: pair.slice(1).join(":").trim(), start }));

interface MarkupScan {
  readonly inlineStyles: Array<Declaration>;
  readonly classUses: Array<ClassUse>;
  readonly copy: Array<Copy>;
}

// Attributes whose value a person reads or hears.
const COPY_ATTRIBUTES = new Set([
  "kicker",
  "eyebrow",
  "title",
  "subtitle",
  "description",
  "label",
  "placeholder",
  "aria-label",
  "alt",
]);
// Elements whose text is code or a key, not copy.
const NOT_COPY = new Set(["code", "kbd", "pre", "style", "script", "title"]);

const toMarkup = (node: AstNode, source: string, scan: MarkupScan): ReadonlyArray<MarkupNode> => {
  if (node.type === "Text") {
    scan.copy.push({ text: String(node["data"]), start: node.start });
    return [];
  }
  if (ELEMENT_TYPES.has(node.type) && NOT_COPY.has(String(node["name"]))) {
    return [];
  }
  if (!ELEMENT_TYPES.has(node.type)) {
    return fragmentChildren(node).flatMap((child) => toMarkup(child, source, scan));
  }
  const attributes = new Map<string, string | undefined>();
  const classes: Array<string> = [];
  for (const attribute of nodesIn(node["attributes"])) {
    const name = String(attribute["name"]);
    if (attribute.type === "Attribute") {
      const text = staticText(attribute["value"]);
      attributes.set(name, text);
      if (COPY_ATTRIBUTES.has(name) && text !== undefined) {
        scan.copy.push({ text, start: attribute.start });
      }
      if (name === "class") {
        const uses = classNamesOf(attribute, source);
        scan.classUses.push(...uses);
        classes.push(...uses.map((use) => use.name));
      }
      if (name === "style" && text !== undefined) {
        scan.inlineStyles.push(...parseInlineStyle(text, attribute.start));
      }
    }
    if (attribute.type === "ClassDirective") {
      scan.classUses.push({ name, start: attribute.start });
      classes.push(name);
    }
    if (attribute.type === "StyleDirective") {
      const text = staticText(attribute["value"]);
      if (text !== undefined) {
        scan.inlineStyles.push({ property: name, value: text, start: attribute.start });
      }
    }
  }
  const children = fragmentChildren(node).flatMap((child) => toMarkup(child, source, scan));
  return [
    {
      name: String(node["name"]),
      isComponent: node.type === "Component" || node.type === "SvelteComponent",
      attributes,
      classes,
      start: node.start,
      children,
    },
  ];
};

const declarationsIn = (block: unknown): Array<Declaration> =>
  isNode(block)
    ? nodesIn(block["children"])
        .filter((child) => child.type === "Declaration")
        .map((child) => ({
          property: String(child["property"]),
          value: String(child["value"]),
          start: child.start,
        }))
    : [];

/** The class names at the end of each selector in a rule's prelude: `.a .b:hover` gives `b`. */
const subjectClasses = (prelude: unknown): Array<string> =>
  nodesIn(isNode(prelude) ? prelude["children"] : []).flatMap((complex) => {
    const relatives = nodesIn(complex["children"]);
    const subject = relatives.at(-1);
    if (subject === undefined) {
      return [];
    }
    return nodesIn(subject["selectors"])
      .filter((selector) => selector.type === "ClassSelector")
      .map((selector) => String(selector["name"]));
  });

interface StyleScan {
  readonly styles: Array<Declaration>;
  readonly classRules: Array<{ classes: Array<string>; declarations: Array<Declaration> }>;
}

const scanStyle = (node: AstNode, scan: StyleScan): void => {
  const block = node["block"];
  if (node.type === "Rule") {
    const declarations = declarationsIn(block);
    scan.styles.push(...declarations);
    scan.classRules.push({ classes: subjectClasses(node["prelude"]), declarations });
  }
  if (isNode(block)) {
    for (const child of nodesIn(block["children"])) {
      scanStyle(child, scan);
    }
  }
};

// `import Default, { a, b as c } from "x"` and `import * as Name from "x"`, not `import type`.
const IMPORT = new RegExp(
  [
    "import\\s+(?!type\\b)([\\w$]+\\s*,?\\s*)?",
    "(?:\\{([^}]*)\\}|\\*\\s+as\\s+([\\w$]+))?",
    "\\s*from\\s*[\"']([^\"']+)[\"']",
  ].join(""),
  "g",
);

const importsOf = (script: string): Array<ImportedName> =>
  [...script.matchAll(IMPORT)].flatMap((match) => {
    const source = match[4]!;
    const names: Array<ImportedName> = [];
    const defaultName = match[1]?.replace(",", "").trim();
    if (defaultName) {
      names.push({ local: defaultName, imported: "default", source });
    }
    if (match[3]) {
      names.push({ local: match[3], imported: "*", source });
    }
    for (const specifier of (match[2] ?? "").split(",")) {
      const cleaned = specifier.replace(/^\s*type\s+/, "").trim();
      if (cleaned === "" || specifier.trim().startsWith("type ")) {
        continue;
      }
      const [imported, local] = cleaned.split(/\s+as\s+/);
      names.push({ local: (local ?? imported)!.trim(), imported: imported!.trim(), source });
    }
    return names;
  });

// The browser's own blocking dialogs: unstyled, untranslated and outside the design system.
const NATIVE_DIALOG = /(?<![\w.$])(?:window\.)?(?:confirm|alert|prompt)\s*\(/g;

/** Parses one Svelte component into the parts the rules read. */
export const readSvelteFile = (source: string): SvelteFile => {
  const ast = parse(source, { modern: true }) as unknown as AstNode;
  const style: StyleScan = { styles: [], classRules: [] };
  if (isNode(ast["css"])) {
    for (const child of nodesIn(ast["css"]["children"])) {
      scanStyle(child, style);
    }
  }
  const markupScan: MarkupScan = { inlineStyles: [], classUses: [], copy: [] };
  const fragment = ast["fragment"];
  const topLevel = isNode(fragment) ? nodesIn(fragment["nodes"]) : [];
  const markup = topLevel.flatMap((node) => toMarkup(node, source, markupScan));
  const scripts = [ast["instance"], ast["module"]].filter(isNode);
  const script = scripts.map((node) => source.slice(node.start, Number(node["end"]))).join("\n");
  const nativeDialogs = scripts.flatMap((node) =>
    [...source.slice(node.start, Number(node["end"])).matchAll(NATIVE_DIALOG)].map(
      (match) => node.start + match.index,
    ),
  );
  return {
    styles: style.styles,
    classRules: style.classRules,
    inlineStyles: markupScan.inlineStyles,
    classUses: markupScan.classUses,
    markup,
    imports: importsOf(script),
    copy: markupScan.copy,
    nativeDialogs,
  };
};

/** 1-based line of an offset. */
export const lineAt = (source: string, offset: number): number =>
  source.slice(0, offset).split("\n").length;
