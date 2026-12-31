/**
 * The layout checks, run inside the page. Playwright sends each function to the browser as
 * source, so every helper lives inside the function that uses it; nothing here may reach a
 * module-level name.
 */

export type AuditRule =
  | "page-error"
  | "horizontal-scroll"
  | "long-word-overflow"
  | "row-height"
  | "text-inset"
  | "capsule-multiline"
  | "radius-not-concentric"
  | "row-plate"
  | "bare-status-in-bar"
  | "row-items-not-centred"
  | "empty-bar"
  | "header-slot-budget"
  | "text-truncated"
  | "plural-text"
  | "small-prose"
  | "heading-tops-differ"
  | "grid-orphan"
  | "tap-target"
  | "row-text-misaligned"
  | "bare-text-action"
  | "field-lookalike"
  | "surface-in-surface"
  | "skeleton-shift"
  | "focus-ring-missing"
  | "focus-ring-clipped"
  | "focus-ring-square";

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PageFinding {
  readonly rule: AuditRule;
  /** Where in the page, stable across widths, languages and themes: tags, slots and classes. */
  readonly element: string;
  readonly detail: string;
  readonly box: Box;
}

/** The boxes a skeleton is compared on with the page it stands in for. */
export interface Layout {
  /** `main` and its direct children. */
  readonly columns: ReadonlyArray<Box>;
  /** The room's header band. */
  readonly band: Box | null;
  /** The first list row. */
  readonly firstRow: Box | null;
  /** The first library tile. */
  readonly firstTile: Box | null;
}

export interface Measured {
  readonly findings: ReadonlyArray<PageFinding>;
  readonly layout: Layout;
}

/** Every static check on the page as it is now. */
export const measurePage = (): Measured => {
  // Pixels a measurement may be off by from subpixel layout.
  const TOLERANCE = 1;
  // A side-by-side pair of controls is at most this far apart.
  const NEIGHBOUR_GAP = 32;
  // A block this tall that keeps a capsule's radius holds more than one line.
  const MULTILINE_HEIGHT = 64;
  // Text closer than this to a rounded box's side reads as pressed against the curve. In a
  // capsule (a button, a chip) the curve takes room only near the top and bottom edges, so the
  // text clears the curve at its own height: r - sqrt(r² - (r - d)²), d being the text's distance
  // from the nearer top or bottom edge. Any other rounded block keeps text its radius in; a card
  // (a raised surface) at least the card padding too. A chip, alert or bubble is not a card.
  const curveInset = (radius: number, edgeDistance: number) => {
    const d = Math.max(0, edgeDistance);
    return d >= radius ? 0 : radius - Math.sqrt(radius ** 2 - (radius - d) ** 2);
  };
  // A circle holding a short glyph (an avatar's initials) is a mark, not text in a box.
  const GLYPH_LENGTH = 3;
  const blockInset = (radius: number, cardPadding: number, isCard: boolean) =>
    isCard ? Math.max(radius, cardPadding) : radius;
  // Slack for concentric corners and aligned text edges.
  const ALIGNMENT_TOLERANCE = 2;

  const findings: Array<PageFinding> = [];
  const viewportWidth = window.innerWidth;

  const boxOf = (element: Element): Box => {
    const rect = element.getBoundingClientRect();
    return {
      x: Math.round(rect.x + window.scrollX),
      y: Math.round(rect.y + window.scrollY),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };
  };

  const describe = (element: Element): string => {
    const parts: Array<string> = [];
    let current: Element | null = element;
    for (let depth = 0; current !== null && current !== document.body && depth < 4; depth++) {
      const slot = current.getAttribute("data-slot");
      const classes = [...current.classList]
        .filter((name) => !name.startsWith("svelte-") && !/\d{3,}/.test(name))
        .slice(0, 2);
      const tag = current.tagName.toLowerCase();
      parts.unshift(
        `${tag}${slot ? `[${slot}]` : ""}${classes.map((name) => `.${name}`).join("")}`,
      );
      current = current.parentElement;
    }
    return parts.join(" > ");
  };

  const push = (rule: AuditRule, element: Element, detail: string) =>
    findings.push({ rule, element: describe(element), detail, box: boxOf(element) });

  const isVisible = (element: Element): boolean => {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const style = getComputedStyle(element);
    return style.visibility !== "hidden" && style.display !== "none" && style.opacity !== "0";
  };

  const isTransparent = (colour: string): boolean =>
    colour === "transparent" || /rgba\(.*,\s*0\)$/.test(colour) || /\/\s*0\)$/.test(colour);

  const radiusOf = (style: CSSStyleDeclaration): number =>
    Math.max(
      parseFloat(style.borderTopLeftRadius) || 0,
      parseFloat(style.borderTopRightRadius) || 0,
      parseFloat(style.borderBottomLeftRadius) || 0,
      parseFloat(style.borderBottomRightRadius) || 0,
    );

  const hasEdge = (style: CSSStyleDeclaration): boolean =>
    (parseFloat(style.borderTopWidth) || 0) > 0 || (parseFloat(style.borderLeftWidth) || 0) > 0;

  const isBox = (element: Element): boolean => {
    const style = getComputedStyle(element);
    return (
      !isTransparent(style.backgroundColor) ||
      style.backgroundImage !== "none" ||
      style.boxShadow !== "none" ||
      hasEdge(style)
    );
  };

  const probe = (
    css: string,
    property: "boxShadow" | "paddingLeft" | "borderTopLeftRadius",
  ): string => {
    const element = document.createElement("div");
    element.setAttribute("style", css);
    document.body.append(element);
    const value = getComputedStyle(element)[property];
    element.remove();
    return value;
  };

  const all = [...document.body.querySelectorAll("*")].filter(isVisible);
  const cardPadding = parseFloat(probe("padding-left: var(--card-padding)", "paddingLeft")) || 24;
  // A raised card: the shadow the card elevation tokens compute to.
  const surfaceShadows = new Set(
    ["var(--card-elevation)", "var(--card-elevation-hero)"]
      .map((token) => probe(`box-shadow: ${token}`, "boxShadow"))
      .filter((shadow) => shadow !== "none"),
  );
  const isSurface = (element: Element) => surfaceShadows.has(getComputedStyle(element).boxShadow);
  const surfaceAround = (element: Element): Element | null => {
    let outer = element.parentElement;
    while (outer !== null && !isSurface(outer)) outer = outer.parentElement;
    return outer;
  };

  // Controls side by side share one height.
  const CONTROL =
    'button, a[data-slot="button"], [role="button"], select, [data-slot="badge"], ' +
    '[data-slot="capsule"], [data-slot="segmented-control"], ' +
    'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):not([type="range"])';
  // One control drawn in parts (a segmented track's items and thumb): the parts are not checked
  // as controls, actions or surfaces of their own.
  const COMPOSITE = '[data-slot="segmented-control"], [role="radiogroup"], [role="tablist"]';
  const controls = all.filter(
    (element) =>
      element.matches(CONTROL) &&
      (element.matches(COMPOSITE) || element.parentElement?.closest(COMPOSITE) == null) &&
      // The design catalog sets the sm, md and lg sizes side by side on purpose.
      element.closest(".specimen__body") === null,
  );
  const reported = new Set<string>();
  for (const a of controls) {
    for (const b of controls) {
      if (a === b || a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const gap = rb.left - ra.right;
      const sameRow = Math.abs(ra.top + ra.height / 2 - (rb.top + rb.height / 2)) <= 2;
      const differ = Math.abs(ra.height - rb.height) > TOLERANCE;
      if (gap < 0 || gap > NEIGHBOUR_GAP || !sameRow || !differ) continue;
      const key = `${describe(a)}|${describe(b)}`;
      if (reported.has(key)) continue;
      reported.add(key);
      push(
        "row-height",
        a,
        `${Math.round(ra.height)}px beside ${Math.round(rb.height)}px (${describe(b)})`,
      );
    }
  }

  // Text in a rounded box keeps clear of its curve; a multi-line block isn't a capsule.
  const nearestBox = (node: Node): Element | null => {
    for (let element = node.parentElement; element !== null; element = element.parentElement) {
      if (radiusOf(getComputedStyle(element)) > 0 && isBox(element)) return element;
      if (element === document.body) return null;
    }
    return null;
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const textByBox = new Map<Element, Array<{ rect: DOMRect; text: string }>>();
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if ((node.textContent ?? "").trim() === "") continue;
    const parent = node.parentElement;
    if (parent === null || !isVisible(parent)) continue;
    // A visually hidden label (1px, clipped) is read aloud, never seen against a curve.
    const parentRect = parent.getBoundingClientRect();
    if (parentRect.width <= 1 || parentRect.height <= 1) continue;
    const box = nearestBox(node);
    if (box === null) continue;
    // Only the visible characters: a template's leading or trailing space collapses at the line's
    // end, and Chromium on Linux still gives it width where macOS doesn't.
    const content = node.textContent ?? "";
    const start = content.length - content.trimStart().length;
    const end = content.trimEnd().length;
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    const text = content.trim().slice(0, 30);
    // Text cut off by an ellipsis or a clipping ancestor is measured where it shows.
    let clipLeft = -Infinity;
    let clipRight = Infinity;
    for (let element: Element | null = parent; element !== null; element = element.parentElement) {
      if (getComputedStyle(element).overflowX !== "visible") {
        const bounds = element.getBoundingClientRect();
        clipLeft = Math.max(clipLeft, bounds.left);
        clipRight = Math.min(clipRight, bounds.right);
      }
      if (element === box) break;
    }
    const rects = [...range.getClientRects()]
      .map((line) => {
        const left = Math.max(line.left, clipLeft);
        const right = Math.min(line.right, clipRight);
        return new DOMRect(left, line.top, right - left, line.height);
      })
      .filter((rect) => rect.width > 0)
      .map((rect) => ({ rect, text }));
    textByBox.set(box, [...(textByBox.get(box) ?? []), ...rects]);
  }
  for (const [box, rects] of textByBox) {
    const rect = box.getBoundingClientRect();
    if (rect.width >= viewportWidth * 0.9 && rect.height >= window.innerHeight * 0.9) continue;
    const radius = Math.min(radiusOf(getComputedStyle(box)), rect.height / 2);
    const capsule = radius >= rect.height / 2 - TOLERANCE;
    if (capsule && rect.height > MULTILINE_HEIGHT) {
      push("capsule-multiline", box, `${Math.round(rect.height)}px tall with a capsule radius`);
    }
    const circle = Math.abs(rect.width - rect.height) <= TOLERANCE && capsule;
    if (circle && (box.textContent ?? "").trim().length <= GLYPH_LENGTH) continue;
    // The tightest text line: its clearance from the side and the clearance it needs there.
    const lines = rects.map(({ rect: line, text }) => {
      const edgeDistance = Math.min(line.top - rect.top, rect.bottom - line.bottom);
      const left = line.left - rect.left;
      const right = rect.right - line.right;
      return {
        text,
        side: left <= right ? "left" : "right",
        inset: Math.min(left, right),
        required: capsule
          ? curveInset(radius, edgeDistance)
          : blockInset(radius, cardPadding, isSurface(box)),
      };
    });
    if (lines.length === 0) continue;
    const tightest = lines.reduce((a, b) => (b.inset - b.required < a.inset - a.required ? b : a));
    const { inset, required, text, side } = tightest;
    if (inset < required - TOLERANCE) {
      push(
        "text-inset",
        box,
        [
          `text ${inset.toFixed(1)}px from a ${Math.round(radius)}px curve,`,
          `needs ${Math.round(required)}px ("${text}", ${side})`,
        ].join(" "),
      );
    }
  }

  // A rounded block inside another keeps its corners concentric: its radius is at most the
  // outer radius less the space between them.
  const roundedBoxes = all.filter((e) => radiusOf(getComputedStyle(e)) > 0 && isBox(e));
  // Controls are capsules sized by their own height; the rule is for blocks (rows, panels).
  const isBlock = (element: Element): boolean => {
    const rect = element.getBoundingClientRect();
    const capsule = radiusOf(getComputedStyle(element)) >= rect.height / 2 - TOLERANCE;
    return !capsule && !element.matches(CONTROL);
  };
  for (const inner of roundedBoxes.filter(isBlock)) {
    let outer = inner.parentElement;
    while (outer !== null && !roundedBoxes.includes(outer)) outer = outer.parentElement;
    if (outer === null) continue;
    const a = inner.getBoundingClientRect();
    const b = outer.getBoundingClientRect();
    const gap = Math.max(
      0,
      Math.min(a.left - b.left, b.right - a.right, a.top - b.top, b.bottom - a.bottom),
    );
    const innerRadius = Math.min(radiusOf(getComputedStyle(inner)), a.height / 2, a.width / 2);
    const outerRadius = Math.min(radiusOf(getComputedStyle(outer)), b.height / 2, b.width / 2);
    // A block set in by the outer radius or more clears the curve; its corner is its own.
    if (gap >= outerRadius) continue;
    const allowed = Math.max(0, outerRadius - gap);
    if (innerRadius > allowed + ALIGNMENT_TOLERANCE) {
      push(
        "radius-not-concentric",
        inner,
        [
          `radius ${Math.round(innerRadius)}px ${Math.round(gap)}px inside`,
          `a ${Math.round(outerRadius)}px corner, at most ${Math.round(allowed)}px`,
        ].join(" "),
      );
    }
  }

  // Rows in a card start their text where the card's title starts.
  const firstTextLeft = (element: Element): number | null => {
    const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node !== null; node = texts.nextNode()) {
      const content = node.textContent ?? "";
      if (content.trim() === "") continue;
      const range = document.createRange();
      range.setStart(node, content.length - content.trimStart().length);
      range.setEnd(node, content.trimEnd().length);
      const rect = range.getBoundingClientRect();
      if (rect.width > 0) return rect.left;
    }
    return null;
  };
  const CARD =
    '[data-slot="section"][data-variant="card"], [data-slot="card"], [data-slot="surface"]';
  const TITLE = '.section__title, [data-slot="card-title"], h2, h3';
  const ROW = '[data-slot="row"], li, [role="listitem"], [role="option"]';
  for (const card of all.filter((e) => e.matches(CARD))) {
    const title = card.querySelector(TITLE);
    const titleLeft = title === null ? null : firstTextLeft(title);
    if (titleLeft === null) continue;
    // With a mark before the title, row text lines up with the title text; without one, the
    // row's leading edge (its own mark, or its text) does.
    const headerHasMedia = card.querySelector(".section__media") !== null;
    for (const row of card.querySelectorAll(ROW)) {
      if (!isVisible(row) || row.closest(CARD) !== card) continue;
      // The row's content, not its box: a Row's box reaches past the text line for its hover
      // plate. Leaf elements (a mark, an icon, a text span) and text say where content starts.
      const leaves = [...row.querySelectorAll("*")].filter(
        (element) =>
          isVisible(element) && (element.children.length === 0 || element.matches("svg")),
      );
      const leafLefts = leaves.map((element) => element.getBoundingClientRect().left);
      const textLeft = firstTextLeft(row);
      const contentLefts = textLeft === null ? leafLefts : [...leafLefts, textLeft];
      const leadingLeft = contentLefts.length === 0 ? null : Math.min(...contentLefts);
      const rowLeft = headerHasMedia ? textLeft : leadingLeft;
      if (rowLeft === null || Math.abs(rowLeft - titleLeft) <= ALIGNMENT_TOLERANCE) continue;
      const what = headerHasMedia ? "text" : "leading edge";
      push(
        "row-text-misaligned",
        row,
        `${what} starts ${Math.round(rowLeft - titleLeft)}px from the card title's edge`,
      );
    }
  }

  // Rows in a surface stand on the surface: no plate of their own (use Row from the design
  // system, whose plate shows only on hover).
  // A row is a list item, a Row, or a line at least a row tall holding text: not a badge or
  // an avatar inside one.
  const LIST_ITEM = 'li, [role="listitem"], [role="option"], [data-slot="row"]';
  const rowHeight = parseFloat(probe("padding-left: var(--row-height)", "paddingLeft")) || 64;
  const inSurface = (element: Element) =>
    element.closest(CARD) !== null || surfaceAround(element) !== null;
  const isRow = (element: Element): boolean => {
    if (element.matches(LIST_ITEM)) return true;
    const tall = element.getBoundingClientRect().height >= rowHeight - TOLERANCE;
    const hasText = (element.textContent ?? "").trim() !== "";
    return element.parentElement?.matches(LIST_ITEM) === true && tall && hasText;
  };
  for (const element of all) {
    if (!isRow(element) || !inSurface(element)) continue;
    const style = getComputedStyle(element);
    if (isTransparent(style.backgroundColor) || radiusOf(style) === 0) continue;
    push("row-plate", element, "a row in a surface draws its own plate");
  }

  // An action is a control, not bare text; a status in an action bar too.
  const ACTION = 'a[href], button, [role="button"], [role="link"]';
  const isProse = (element: Element): boolean => {
    const parent = element.parentElement;
    if (parent === null || getComputedStyle(element).display !== "inline") return false;
    return [...parent.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "",
    );
  };
  const looksBare = (element: Element): boolean => {
    const style = getComputedStyle(element);
    return (
      !isBox(element) &&
      !style.textDecorationLine.includes("underline") &&
      element.querySelector("svg, img, [data-slot]") === null &&
      (element.textContent ?? "").trim() !== ""
    );
  };
  for (const element of all.filter((e) => e.matches(ACTION))) {
    const inChrome = element.closest(`nav, footer, [role="menu"], [role="listbox"], ${COMPOSITE}`);
    if (inChrome !== null) continue;
    // The logo goes home; it is a brand mark, not an action.
    const isHome = /^\/(?:[a-z]{2})?\/?$/.test(element.getAttribute("href") ?? "-");
    if (isHome || element.matches('[class*="brand"]')) continue;
    if (isProse(element) || !looksBare(element)) continue;
    push("bare-text-action", element, `"${(element.textContent ?? "").trim().slice(0, 40)}"`);
  }
  // A status beside actions ("waiting for 1 more player") belongs to one bar: allowed only when
  // the bar is a single material surface and the status is part of it, leading the buttons and
  // centred on their line (or, stacked on a phone, above them). Status text with no backing, next to buttons on the page, fails.
  const statusText = (element: Element): string => (element.textContent ?? "").trim();
  const isStatus = (element: Element): boolean =>
    element.children.length === 0 &&
    isVisible(element) &&
    element.closest(`${ACTION}, label, h1, h2, h3, h4, h5, h6`) === null &&
    looksBare(element);
  const centreY = (element: Element): number => {
    const rect = element.getBoundingClientRect();
    return rect.top + rect.height / 2;
  };
  const isMaterial = (element: Element): boolean => {
    const style = getComputedStyle(element);
    const backdrop = style.backdropFilter !== "none" && style.backdropFilter !== "";
    return isBox(element) || backdrop;
  };
  // The status as one block: the nearest ancestor holding every status line of the bar (a title
  // and its note), unless that ancestor also holds the buttons.
  const statusBlock = (bar: Element, leaves: ReadonlyArray<Element>): Element | null => {
    const first = leaves[0];
    if (first === undefined) return null;
    let block: Element = first;
    while (!leaves.every((leaf) => block.contains(leaf))) {
      if (block.parentElement === null || block.parentElement === bar) return null;
      block = block.parentElement;
    }
    const holdsButtons = controls.some((control) => block.contains(control));
    return holdsButtons ? null : block;
  };
  const statusFinding = (bar: Element, block: Element, buttons: ReadonlyArray<Element>) => {
    if (!isMaterial(bar)) return "the bar has no surface";
    const rect = block.getBoundingClientRect();
    const firstButtonLeft = Math.min(...buttons.map((b) => b.getBoundingClientRect().left));
    const topButton = Math.min(...buttons.map((b) => b.getBoundingClientRect().top));
    // On a phone the bar stacks the status over full-width buttons: above them, it still leads.
    const above = rect.bottom <= topButton + TOLERANCE;
    if (above) return null;
    const leads = rect.right <= firstButtonLeft + TOLERANCE;
    if (!leads) return "not leading the buttons";
    const onLine = buttons.some(
      (button) => Math.abs(centreY(button) - centreY(block)) <= ALIGNMENT_TOLERANCE,
    );
    return onLine ? null : "off the buttons' line";
  };
  const bars = all.filter((e) => e.matches('[data-slot="action-bar"]'));
  for (const bar of bars) {
    const buttons = controls.filter((control) => bar.contains(control));
    if (buttons.length === 0) continue;
    const leaves = [...bar.querySelectorAll("*")].filter(isStatus);
    const block = statusBlock(bar, leaves);
    const blocks = block === null ? leaves : [block];
    for (const element of blocks) {
      const why = statusFinding(bar, element, buttons);
      if (why === null) continue;
      push("bare-status-in-bar", element, `"${statusText(element).slice(0, 40)}": ${why}`);
    }
  }
  for (const element of all.filter(isStatus)) {
    if (bars.some((bar) => bar.contains(element)) || nearestBox(element) !== null) continue;
    // A page header's subtitle and a catalog's specimen label describe, they don't report.
    if (element.closest("header, .specimen") !== null) continue;
    const rect = element.getBoundingClientRect();
    // Beside a button in the same row of actions: one parent holds both.
    const row = element.parentElement;
    const beside = controls.some((control) => {
      const other = control.getBoundingClientRect();
      const gap = Math.max(other.left - rect.right, rect.left - other.right);
      const sameLine = Math.abs(centreY(control) - centreY(element)) <= other.height / 2;
      const sameRow = row !== null && control.parentElement === row;
      return gap >= 0 && gap <= NEIGHBOUR_GAP && sameLine && sameRow;
    });
    if (beside) {
      push(
        "bare-status-in-bar",
        element,
        `"${statusText(element).slice(0, 40)}": beside buttons with no bar under it`,
      );
    }
  }

  // Only a field looks like a field.
  const well = probe("box-shadow: var(--field-well)", "boxShadow");
  const FIELD =
    'input, textarea, select, [contenteditable="true"], [role="textbox"], [role="combobox"], ' +
    '[role="searchbox"], [role="spinbutton"]';
  const fieldRadius = parseFloat(
    probe("border-radius: var(--radius-field)", "borderTopLeftRadius"),
  );
  // Things that may carry a fill at the field radius: controls, list rows and named parts.
  const NOT_A_VALUE =
    'button, a, label, summary, [role], [data-slot="badge"], [data-slot="capsule"], ' +
    '[data-slot="avatar"], [data-slot="row"], [data-slot="value"]';
  const RADIUS_TOLERANCE = 0.5;
  const isFieldPlate = (element: Element): boolean => {
    const style = getComputedStyle(element);
    const filled = !isTransparent(style.backgroundColor) || style.boxShadow === well;
    const fieldShaped = Math.abs(radiusOf(style) - fieldRadius) <= RADIUS_TOLERANCE;
    return filled && fieldShaped && !isSurface(element);
  };
  const hasOwnText = (element: Element): boolean =>
    [...element.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "",
    ) || [...element.children].some((child) => !isBox(child) && child.textContent?.trim());
  for (const element of all) {
    if (element.matches(FIELD) || element.querySelector(FIELD) !== null) continue;
    if (element.closest(FIELD) !== null) continue;
    const style = getComputedStyle(element);
    if (well !== "none" && style.boxShadow === well) {
      push("field-lookalike", element, "draws the field well but takes no input: use Value");
      continue;
    }
    if (Number.isNaN(fieldRadius) || element.closest(NOT_A_VALUE) !== null) continue;
    if (!isFieldPlate(element) || !hasOwnText(element)) continue;
    push("field-lookalike", element, "a filled block at the field radius shows a value: use Value");
  }

  // A chip, badge or button beside a one-line text in a row (flex or grid) sits on the text's
  // centre line (a card header: the title and its trailing chip).
  const ROW_CENTRE_TOLERANCE = 2;
  // A flex row, or a grid: children placed side by side in one grid row are compared too.
  const isFlexRow = (element: Element): boolean => {
    const style = getComputedStyle(element);
    const flex = style.display === "flex" || style.display === "inline-flex";
    const grid = style.display === "grid" || style.display === "inline-grid";
    return grid || (flex && style.flexDirection.startsWith("row"));
  };
  // The control a row child is: itself, or the one control a wrapper holds and nothing else.
  const controlIn = (child: Element): Element | null => {
    if (child.matches(CONTROL)) return child;
    const inner = [...child.querySelectorAll(CONTROL)].filter(isVisible);
    if (inner.length !== 1) return null;
    const own = (child.textContent ?? "").trim() === (inner[0]!.textContent ?? "").trim();
    return own ? inner[0]! : null;
  };
  // Text a screen reader hears but the eye doesn't (a visually hidden label) has no line.
  const HIDDEN_SIZE = 1;
  const holdsControl = (element: Element): boolean =>
    element.matches(CONTROL) || element.querySelector(CONTROL) !== null;
  const isOneLineText = (element: Element): boolean => {
    if (holdsControl(element) || (element.textContent ?? "").trim() === "") return false;
    const rect = element.getBoundingClientRect();
    if (rect.width <= HIDDEN_SIZE || rect.height <= HIDDEN_SIZE) return false;
    const style = getComputedStyle(element);
    const fontSize = parseFloat(style.fontSize) || 16;
    const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.2;
    // Half a line of slack for padding and rounding; two lines are never this short.
    return rect.height <= lineHeight * 1.5;
  };
  const overlapsVertically = (a: DOMRect, b: DOMRect): boolean =>
    a.top < b.bottom && b.top < a.bottom;
  for (const row of all.filter(isFlexRow)) {
    if (row.matches(COMPOSITE) || row.closest(".specimen__body") !== null) continue;
    const children = [...row.children].filter(isVisible);
    const chips = children.map(controlIn).filter((chip): chip is Element => chip !== null);
    // Beside a two-line block (a title and its meta) a chip centres on the block, so only a
    // one-line text sets the line.
    const text = children.find(isOneLineText);
    if (text === undefined) continue;
    const textRect = text.getBoundingClientRect();
    for (const chip of chips) {
      // A wrapped row puts them on separate lines; that is not a misalignment.
      if (!overlapsVertically(chip.getBoundingClientRect(), textRect)) continue;
      const offset = centreY(chip) - centreY(text);
      if (Math.abs(offset) <= ROW_CENTRE_TOLERANCE) continue;
      const side = offset < 0 ? "above" : "below";
      const label = (text.textContent ?? "").trim().slice(0, 30);
      push(
        "row-items-not-centred",
        chip,
        `centre ${Math.round(Math.abs(offset))}px ${side} "${label}"`,
      );
    }
  }

  // A bar earns its material: one control alone in a wide bar leaves it mostly empty (a bottom
  // bar holding a single small button). The control should stand on the page instead.
  const EMPTY_BAR_SHARE = 0.25;
  const isBar = (element: Element): boolean => {
    if (element.matches('[data-slot="action-bar"]')) return true;
    const position = getComputedStyle(element).position;
    const pinned = position === "fixed" || position === "sticky";
    return pinned && element.closest("header") === null && isMaterial(element);
  };
  const contentExtent = (bar: Element): { readonly left: number; readonly right: number } => {
    let left = Infinity;
    let right = -Infinity;
    const take = (rect: DOMRect) => {
      if (rect.width === 0) return;
      left = Math.min(left, rect.left);
      right = Math.max(right, rect.right);
    };
    const walker = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      if ((node.textContent ?? "").trim() === "") continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      take(range.getBoundingClientRect());
    }
    for (const part of bar.querySelectorAll(`${CONTROL}, svg, img`)) {
      if (isVisible(part)) take(part.getBoundingClientRect());
    }
    return { left, right };
  };
  for (const bar of all.filter(isBar)) {
    const inside = controls.filter((control) => bar.contains(control) && control !== bar);
    // An action bar with no action at all is a slab of material holding nothing to do.
    // A skeleton's bar holds placeholders, and the catalog shows an empty bar as a specimen.
    const placeholder = bar.querySelector('[data-slot="skeleton"]') !== null;
    const specimen = bar.closest(".specimen__body, .specimen") !== null;
    const actionBar = bar.matches('[data-slot="action-bar"]') && !placeholder && !specimen;
    if (inside.length === 0 && actionBar) {
      push("empty-bar", bar, "an action bar with no control");
      continue;
    }
    if (inside.length !== 1) continue;
    const width = bar.getBoundingClientRect().width;
    const extent = contentExtent(bar);
    const share = (extent.right - extent.left) / width;
    if (share >= EMPTY_BAR_SHARE) continue;
    push(
      "empty-bar",
      bar,
      `one control fills ${Math.round(share * 100)}% of a ${Math.round(width)}px bar`,
    );
  }

  // A phone header holds the brand and at most this many controls: 360px less two 16px gutters
  // is 328px; the brand takes about 140px, and three 44px controls with 8px gaps take 156px,
  // leaving room for a longer word in another language.
  const PHONE_WIDTH = 600;
  const HEADER_PHONE_SLOTS = 3;
  if (viewportWidth < PHONE_WIDTH) {
    const headers = all.filter(
      (element) => element.matches("header") && element.closest("main, article, section") === null,
    );
    for (const header of headers) {
      const slots = [...header.querySelectorAll('button, a, [role="button"]')]
        .filter(isVisible)
        .filter((slot) => slot.parentElement?.closest('button, a, [role="button"]') == null)
        .filter((slot) => !/^\/(?:[a-z]{2})?\/?$/.test(slot.getAttribute("href") ?? "-"))
        .filter((slot) => !slot.matches('[class*="brand"]'));
      if (slots.length <= HEADER_PHONE_SLOTS) continue;
      push(
        "header-slot-budget",
        header,
        `${slots.length} controls beside the brand, ${HEADER_PHONE_SLOTS} fit a phone`,
      );
    }
  }

  // Text cut short: a heading or a segmented label never ellipsizes, and a cut name keeps at
  // least a few characters in view.
  const MIN_VISIBLE_CHARACTERS = 8;
  const ALWAYS_WHOLE = 'h1, h2, h3, [data-slot="segmented-control"] *, [role="tab"]';
  for (const element of all) {
    const text = (element.textContent ?? "").trim();
    const isLeaf = element.children.length === 0;
    if (text === "" || (!isLeaf && !element.matches(ALWAYS_WHOLE))) continue;
    const overflowing = element.scrollWidth > element.clientWidth + TOLERANCE;
    if (!overflowing || element.clientWidth === 0) continue;
    const style = getComputedStyle(element);
    const cuts = style.textOverflow === "ellipsis" || style.overflowX !== "visible";
    if (!cuts) continue;
    const shown = Math.floor((text.length * element.clientWidth) / element.scrollWidth);
    // Nothing shown is hidden on purpose (a wordmark a phone drops, a screen-reader label).
    if (shown === 0) continue;
    if (element.matches(ALWAYS_WHOLE) || shown < MIN_VISIBLE_CHARACTERS) {
      push("text-truncated", element, `"${text.slice(0, 30)}" shows ${shown} of ${text.length}`);
    }
  }

  // "1 games": a count of one with a plural noun (English pages).
  if (document.documentElement.lang.startsWith("en")) {
    const ONE_PLURAL = /(?:^|[^\d.,])1 (?![a-z]*ss\b)[a-z]+s\b/i;
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = texts.nextNode(); node !== null; node = texts.nextNode()) {
      const parent = node.parentElement;
      const match = ONE_PLURAL.exec(node.textContent ?? "");
      if (match === null || parent === null || !isVisible(parent)) continue;
      push("plural-text", parent, `"${match[0].trim()}"`);
    }
  }

  // Prose is read, so it is at least 14px: a paragraph, list item or definition with a sentence
  // in it. Captions, badges and chrome are smaller on purpose.
  const PROSE_MIN_SIZE = 14;
  const PROSE_MIN_LENGTH = 40;
  const NOT_PROSE = 'nav, footer, header, figcaption, small, [data-slot="badge"], .specimen';
  for (const element of all.filter((e) => e.matches("p, li, dd"))) {
    if (element.closest(NOT_PROSE) !== null) continue;
    if ((element.textContent ?? "").trim().length < PROSE_MIN_LENGTH) continue;
    const size = parseFloat(getComputedStyle(element).fontSize);
    if (size >= PROSE_MIN_SIZE) continue;
    push("small-prose", element, `${size}px prose, at least ${PROSE_MIN_SIZE}px`);
  }

  // Cards side by side in one row start their headings on one line.
  const HEADING = "h2, h3, h4";
  for (const row of all.filter(
    (e) => getComputedStyle(e).display.includes("grid") || isFlexRow(e),
  )) {
    const cards = [...row.children].filter((child) => isVisible(child) && isBox(child));
    if (cards.length < 2) continue;
    const tops = cards.map((card) => Math.round(card.getBoundingClientRect().top));
    const firstRow = cards.filter((_, index) => Math.abs(tops[index]! - tops[0]!) <= TOLERANCE);
    const headings = firstRow
      .map((card) => card.querySelector(HEADING))
      .filter((heading): heading is Element => heading !== null && isVisible(heading));
    if (headings.length < 2) continue;
    const headingTops = headings.map((heading) => heading.getBoundingClientRect().top);
    const spread = Math.max(...headingTops) - Math.min(...headingTops);
    if (spread <= ALIGNMENT_TOLERANCE) continue;
    push("heading-tops-differ", row, `sibling card headings ${Math.round(spread)}px apart`);
  }

  // A wrapping grid keeps its last row on the columns: a lone last item starts in column one.
  for (const grid of all.filter((e) => getComputedStyle(e).display.includes("grid"))) {
    const items = [...grid.children].filter(isVisible);
    if (items.length < 3) continue;
    // A list of tiles: items of one width on more than one row (not a row's cells).
    const widths = items.map((item) => item.getBoundingClientRect().width);
    if (Math.max(...widths) - Math.min(...widths) > ALIGNMENT_TOLERANCE) continue;
    const rows = new Set(items.map((item) => Math.round(item.getBoundingClientRect().top)));
    if (rows.size < 2) continue;
    const lefts = [...new Set(items.map((item) => Math.round(item.getBoundingClientRect().left)))];
    if (lefts.length < 2) continue;
    const firstColumn = Math.min(...lefts);
    const last = items.at(-1)!;
    const lastRect = last.getBoundingClientRect();
    const rowMates = items.filter(
      (item) => Math.abs(item.getBoundingClientRect().top - lastRect.top) <= TOLERANCE,
    );
    const leftOfRow = Math.min(...rowMates.map((item) => item.getBoundingClientRect().left));
    if (Math.abs(leftOfRow - firstColumn) <= TOLERANCE) continue;
    push("grid-orphan", last, `the last row starts ${Math.round(leftOfRow - firstColumn)}px in`);
  }

  // On a touch screen a finger needs 44px each way (Apple's minimum hit area). A control may
  // reach it with an absolutely placed ::before or ::after; a link inside a sentence is exempt.
  const TAP_SIZE = 44;
  const TAPPABLE =
    'a[href], button, input:not([type="hidden"]), select, summary, ' +
    '[role="button"], [role="tab"], [role="radio"]';
  const pseudoExtends = (element: Element, rect: DOMRect, which: "::before" | "::after") => {
    const style = getComputedStyle(element, which);
    if (style.content === "none" || style.position !== "absolute") return rect;
    const offset = (value: string) => (value === "auto" ? null : parseFloat(value) || 0);
    const top = offset(style.top);
    const right = offset(style.right);
    const bottom = offset(style.bottom);
    const left = offset(style.left);
    const reach = new DOMRect(
      left === null ? rect.left : rect.left + left,
      top === null ? rect.top : rect.top + top,
      0,
      0,
    );
    const reachRight = right === null ? rect.right : rect.right - right;
    const reachBottom = bottom === null ? rect.bottom : rect.bottom - bottom;
    const unionLeft = Math.min(rect.left, reach.left);
    const unionTop = Math.min(rect.top, reach.top);
    return new DOMRect(
      unionLeft,
      unionTop,
      Math.max(rect.right, reachRight) - unionLeft,
      Math.max(rect.bottom, reachBottom) - unionTop,
    );
  };
  if (window.matchMedia("(pointer: coarse)").matches) {
    for (const element of all.filter((e) => e.matches(TAPPABLE))) {
      if (element.matches(":disabled") || isProse(element)) continue;
      if (element.closest(".specimen__body") !== null) continue;
      const box = element.getBoundingClientRect();
      // A visually hidden input (a radio inside its label) is tapped through its label.
      if (box.width <= 1 || box.height <= 1) continue;
      const hit = pseudoExtends(element, pseudoExtends(element, box, "::before"), "::after");
      const short = Math.min(hit.width, hit.height);
      if (short >= TAP_SIZE - TOLERANCE) continue;
      push(
        "tap-target",
        element,
        `hit area ${Math.round(hit.width)}×${Math.round(hit.height)}px, ${TAP_SIZE}px each way`,
      );
    }
  }

  // One surface per level.
  for (const element of all.filter(isSurface)) {
    if (element.closest(COMPOSITE) !== null) continue;
    const outer = surfaceAround(element);
    if (outer !== null) push("surface-in-surface", element, `inside ${describe(outer)}`);
  }
  const main = document.querySelector("main");
  const columns = main === null ? [] : [main, ...main.children].filter(isVisible).map(boxOf);
  const firstBox = (selector: string): Box | null => {
    const found = [...document.querySelectorAll(selector)].find(isVisible);
    return found === undefined ? null : boxOf(found);
  };
  const layout = {
    columns,
    band: firstBox(".room-band"),
    firstRow: firstBox('[data-slot="row"]'),
    firstTile: firstBox(".tile-grid > li"),
  };
  return { findings, layout };
};

export interface FocusStop {
  readonly element: string;
  readonly finding: { readonly rule: AuditRule; readonly detail: string } | null;
  readonly box: Box;
  /** Repeats the first stop: the walk has come round. */
  readonly signature: string;
}

/** The focus ring of whatever holds focus now: there, unclipped and following the shape. */
export const inspectFocus = (): FocusStop | null => {
  const element = document.activeElement;
  if (element === null || element === document.body || element === document.documentElement) {
    return null;
  }
  const describe = (target: Element): string => {
    const parts: Array<string> = [];
    let current: Element | null = target;
    for (let depth = 0; current !== null && current !== document.body && depth < 4; depth++) {
      const slot = current.getAttribute("data-slot");
      const classes = [...current.classList]
        .filter((name) => !name.startsWith("svelte-") && !/\d{3,}/.test(name))
        .slice(0, 2);
      const tag = current.tagName.toLowerCase();
      parts.unshift(`${tag}${slot ? `[${slot}]` : ""}${classes.map((n) => `.${n}`).join("")}`);
      current = current.parentElement;
    }
    return parts.join(" > ");
  };
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const box = {
    x: Math.round(rect.x + window.scrollX),
    y: Math.round(rect.y + window.scrollY),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
  const signature = `${describe(element)}@${box.x},${box.y}`;
  const stop = (rule: AuditRule | null, detail = "") => ({
    element: describe(element),
    finding: rule === null ? null : { rule, detail },
    box,
    signature,
  });

  const outlineWidth = style.outlineStyle === "none" ? 0 : parseFloat(style.outlineWidth) || 0;
  // A shadow ring has a spread: the fourth length in `rgb(…) 0px 0px 0px 3px`.
  const shadowRing = /(?:^|\))\s*-?[\d.]+px\s+-?[\d.]+px\s+-?[\d.]+px\s+[1-9][\d.]*px/.test(
    style.boxShadow,
  );
  // Fields in a dialog show focus by their caret and fill (foundation.css).
  const dialogField = element.matches("input, textarea") && element.closest('[role="dialog"]');
  if (outlineWidth === 0 && !shadowRing) {
    return dialogField ? stop(null) : stop("focus-ring-missing", "no outline or ring");
  }

  const reach = outlineWidth > 0 ? (parseFloat(style.outlineOffset) || 0) + outlineWidth : 3;
  const ring = {
    left: rect.left - reach,
    right: rect.right + reach,
    top: rect.top - reach,
    bottom: rect.bottom + reach,
  };
  if (ring.left < -1 || ring.right > window.innerWidth + 1) {
    return stop("focus-ring-clipped", "past the window's edge");
  }
  for (let node = element.parentElement; node !== null; node = node.parentElement) {
    if (node === document.documentElement) break;
    const ancestor = getComputedStyle(node);
    const clipsX = ancestor.overflowX !== "visible";
    const clipsY = ancestor.overflowY !== "visible";
    if (!clipsX && !clipsY) continue;
    const bounds = node.getBoundingClientRect();
    const cutX = clipsX && (ring.left < bounds.left - 1 || ring.right > bounds.right + 1);
    const cutY = clipsY && (ring.top < bounds.top - 1 || ring.bottom > bounds.bottom + 1);
    if (cutX || cutY) {
      return stop("focus-ring-clipped", `cut by ${describe(node)} (overflow ${ancestor.overflow})`);
    }
  }

  const ownRadius = parseFloat(style.borderTopLeftRadius) || 0;
  if (ownRadius === 0) {
    const area = rect.width * rect.height;
    const rounded = [...element.children].find((child) => {
      const inner = child.getBoundingClientRect();
      const covers = inner.width * inner.height >= area * 0.9;
      return covers && (parseFloat(getComputedStyle(child).borderTopLeftRadius) || 0) > 0;
    });
    if (rounded !== undefined) {
      return stop("focus-ring-square", `square ring around rounded ${describe(rounded)}`);
    }
  }
  return stop(null);
};

/**
 * Content past the window's right edge. `html` clips horizontal overflow, so the page's
 * scrollWidth never shows it, yet the content is cut off (and iOS lets a finger pan to it):
 * every element in `main` is measured against the window instead. An element inside a clipping
 * or scrolling ancestor that itself ends inside the window is fine.
 */
export const measureOverflow = (rule: AuditRule): ReadonlyArray<PageFinding> => {
  const TOLERANCE = 1;
  // Overflow is reported at its outermost elements; this many are enough to find the cause.
  const MAX_REPORTED = 5;
  const width = document.documentElement.clientWidth;
  const scope = document.querySelector("main") ?? document.body;
  const describe = (target: Element): string => {
    const parts: Array<string> = [];
    let current: Element | null = target;
    for (let depth = 0; current !== null && current !== document.body && depth < 4; depth++) {
      const slot = current.getAttribute("data-slot");
      const classes = [...current.classList]
        .filter((name) => !name.startsWith("svelte-") && !/\d{3,}/.test(name))
        .slice(0, 2);
      const tag = current.tagName.toLowerCase();
      parts.unshift(`${tag}${slot ? `[${slot}]` : ""}${classes.map((n) => `.${n}`).join("")}`);
      current = current.parentElement;
    }
    return parts.join(" > ");
  };
  const isVisible = (element: Element): boolean => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden";
  };
  const clippedInside = (element: Element): boolean => {
    for (let node = element.parentElement; node !== null; node = node.parentElement) {
      if (node === document.documentElement || node === document.body) return false;
      const clips = getComputedStyle(node).overflowX !== "visible";
      if (clips && node.getBoundingClientRect().right <= width + TOLERANCE) return true;
    }
    return false;
  };
  const over = [...scope.querySelectorAll("*")].filter(
    (element) =>
      isVisible(element) &&
      element.getBoundingClientRect().right > width + TOLERANCE &&
      !clippedInside(element),
  );
  const outermost = over.filter((element) => !over.includes(element.parentElement as Element));
  return outermost.slice(0, MAX_REPORTED).map((element) => {
    const rect = element.getBoundingClientRect();
    return {
      rule,
      element: describe(element),
      detail: `reaches ${Math.round(rect.right)}px in a ${width}px window`,
      box: {
        x: Math.round(rect.x + window.scrollX),
        y: Math.round(rect.y + window.scrollY),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
    };
  });
};

/** Appends one unbreakable word of `length` letters to every heading and paragraph in `main`. */
export const appendLongWords = (length: number): number => {
  const word = "W".repeat(length);
  const targets = document.querySelectorAll("main h1, main h2, main h3, main p");
  targets.forEach((element) => element.append(` ${word}`));
  return targets.length;
};
