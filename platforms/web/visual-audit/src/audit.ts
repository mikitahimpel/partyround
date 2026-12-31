import { Effect, Schema } from "effect";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import {
  appendLongWords,
  inspectFocus,
  measureOverflow,
  measurePage,
  type Box,
  type Layout,
  type PageFinding,
} from "./in-page.ts";
import { signatureOf, type Finding } from "./report.ts";
import {
  DESKTOP_HEIGHT,
  DESKTOP_WIDTH,
  LOCALES,
  PHONE_HEIGHT,
  PHONE_WIDTHS,
  SKELETON_PAIRS,
  THEMES,
  pathIn,
  type AuditRoute,
  type Locale,
  type SkeletonPart,
  type StageData,
  type Theme,
} from "./routes.ts";

export class AuditFailed extends Schema.TaggedError<AuditFailed>()("AuditFailed", {
  message: Schema.String,
}) {}

// Pages audited at once; each holds a phone and a desktop tab.
const CONCURRENCY = 4;
// Tab stops walked per page before giving up on coming round to the first.
const MAX_TAB_STOPS = 60;
// After load: entrances finish (Reduce Motion makes them crossfades) and a skeleton held back by
// DelayedLoading (150ms) shows.
const SETTLE_MS = 400;
// After a resize or a theme switch: layout and colour transitions settle.
const RESETTLE_MS = 120;
const NETWORK_IDLE_MS = 5_000;
const NAVIGATION_TIMEOUT_MS = 60_000;
// The width the focus walk runs at: the phone most people hold.
const FOCUS_WIDTH = 390;
const REFERENCE_WIDTH = 390;
// The long-word stress runs on the narrowest phone with a word no column can hold.
const STRESS_WIDTH = 360;
const STRESS_WORD_LENGTH = 50;
// The family `--font-sans` names first; every page is set in it.
const APP_FONT = "Inter Variable";
// Long enough for a cold download on a CI runner; a font missing for this long is broken.
const FONT_TIMEOUT_MS = 10_000;
// JPEG at this quality keeps a full page readable at a fraction of a PNG's size.
const SCREENSHOT_QUALITY = 70;
const LOCALE_COOKIE = "PARAGLIDE_LOCALE";
const THEME_COOKIE = "partyround-theme";

export interface AuditInput {
  readonly baseUrl: string;
  readonly stage: StageData | null;
  readonly routes: ReadonlyArray<AuditRoute>;
  readonly baseline: ReadonlySet<string>;
  readonly shotsDir: string;
}

export interface AuditResult {
  readonly findings: ReadonlyArray<Finding>;
  readonly screenshots: number;
  /** Tab stops walked per route: a page with none was not keyboard-tested. */
  readonly focusStops: Readonly<Record<string, number>>;
}

const attempt = <A>(label: string, run: () => Promise<A>) =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => new AuditFailed({ message: `${label}: ${String(cause)}` }),
  });

type Device = "phone" | "desktop";

const contextKey = (device: Device, signedIn: boolean, locale: Locale) =>
  `${device}/${signedIn ? "host" : "guest"}/${locale}`;

const openContext = (
  browser: Browser,
  input: AuditInput,
  device: Device,
  signedIn: boolean,
  locale: Locale,
) =>
  Effect.gen(function* () {
    const phone = device === "phone";
    const context = yield* attempt("open a browser context", () =>
      browser.newContext({
        baseURL: input.baseUrl,
        viewport: phone
          ? { width: REFERENCE_WIDTH, height: PHONE_HEIGHT }
          : { width: DESKTOP_WIDTH, height: DESKTOP_HEIGHT },
        isMobile: phone,
        hasTouch: phone,
        reducedMotion: "reduce",
        colorScheme: "light",
      }),
    );
    const url = new URL(input.baseUrl);
    yield* attempt("set the language", () =>
      context.addCookies([
        { name: LOCALE_COOKIE, value: locale, domain: url.hostname, path: "/" },
        { name: THEME_COOKIE, value: "light", domain: url.hostname, path: "/" },
      ]),
    );
    if (signedIn && input.stage !== null) {
      yield* signIn(context, input.stage);
    }
    return context;
  });

// better-auth checks the Origin against its own URL, which on the stage is the Worker's.
const signIn = (context: BrowserContext, stage: StageData) =>
  attempt("sign in as the stage host", async () => {
    const response = await context.request.post("/api/auth/sign-in/email", {
      data: { email: stage.host.email, password: stage.host.password },
      headers: { origin: stage.apiOrigin },
    });
    if (!response.ok()) {
      throw new Error(`sign-in answered ${response.status()}: ${await response.text()}`);
    }
  });

/** The `/dev/room/<screen>` ids the preview index links to. */
export const discoverPreviews = (baseUrl: string) =>
  Effect.acquireUseRelease(
    attempt("launch Chromium", () => chromium.launch()),
    (browser) =>
      attempt("read /dev/room", async () => {
        const page = await browser.newPage();
        await page.goto(`${baseUrl}/dev/room`, { timeout: NAVIGATION_TIMEOUT_MS });
        const hrefs = await page.$$eval('a[href^="/dev/room/"]', (links) =>
          links.map((link) => link.getAttribute("href") ?? ""),
        );
        return [...new Set(hrefs.map((href) => href.slice("/dev/room/".length)))].filter(
          (id) => id !== "" && id !== "create",
        );
      }),
    (browser) => Effect.promise(() => browser.close()),
  );

const settle = (page: Page, ms: number) =>
  attempt("let the page settle", async () => {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForTimeout(ms);
  });

const setTheme = (page: Page, theme: Theme) =>
  attempt("switch the theme", async () => {
    await page.emulateMedia({ colorScheme: theme });
    await page.evaluate((value) => {
      document.documentElement.dataset.theme = value;
    }, theme);
  });

const OVERLAY_ID = "visual-audit-overlay";

/** A full-page screenshot with the failing elements outlined. */
const screenshot = (page: Page, path: string, boxes: ReadonlyArray<Box>) =>
  attempt("take a screenshot", async () => {
    await page.evaluate(
      ({ id, marks }) => {
        const layer = document.createElement("div");
        layer.id = id;
        layer.setAttribute(
          "style",
          "position:absolute;inset:0;pointer-events:none;z-index:2147483647",
        );
        for (const mark of marks) {
          const outline = document.createElement("div");
          const css = `position:absolute;left:${mark.x - 2}px;top:${mark.y - 2}px;`;
          const size = `width:${mark.width + 4}px;height:${mark.height + 4}px;`;
          outline.setAttribute("style", `${css}${size}outline:2px solid #e5484d;`);
          layer.append(outline);
        }
        document.body.append(layer);
      },
      { id: OVERLAY_ID, marks: [...boxes] },
    );
    await page.screenshot({ path, fullPage: true, type: "jpeg", quality: SCREENSHOT_QUALITY });
    await page.evaluate((id) => document.getElementById(id)?.remove(), OVERLAY_ID);
  });

const fileName = (route: string, locale: Locale, width: number, theme: Theme) =>
  `${route.replaceAll("/", "_")}--${locale}-${width}-${theme}.jpg`;

interface Visit {
  readonly route: AuditRoute;
  readonly locale: Locale;
}

interface VisitResult {
  readonly findings: Array<Finding>;
  readonly layouts: Map<string, Layout>;
  readonly focusStops: Map<string, number>;
  screenshots: number;
}

const layoutKey = (route: string, locale: Locale, width: number) => `${route}@${locale}@${width}`;

const walkFocus = (page: Page, route: string, locale: Locale) =>
  Effect.gen(function* () {
    const found: Array<Finding> = [];
    const seen = new Set<string>();
    for (let step = 0; step < MAX_TAB_STOPS; step++) {
      yield* attempt("press Tab", () => page.keyboard.press("Tab"));
      const stop = yield* attempt("inspect focus", () => page.evaluate(inspectFocus));
      if (stop === null) {
        if (step > 0) break;
        continue;
      }
      if (seen.has(stop.signature)) break;
      seen.add(stop.signature);
      if (stop.finding !== null) {
        found.push({
          route,
          rule: stop.finding.rule,
          element: stop.element,
          detail: stop.finding.detail,
          locale,
          width: FOCUS_WIDTH,
          theme: "light",
          box: stop.box,
        });
      }
    }
    yield* attempt("blur", () =>
      page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()),
    );
    return { found, stops: seen.size };
  });

const auditOnDevice = (
  context: BrowserContext,
  visit: Visit,
  widths: ReadonlyArray<number>,
  input: AuditInput,
  result: VisitResult,
) =>
  Effect.acquireUseRelease(
    attempt("open a tab", () => context.newPage()),
    (page) =>
      Effect.gen(function* () {
        const { route, locale } = visit;
        const errors: Array<string> = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("console", (message) => {
          // A signed-out page asking for the session gets a 401 by design; the document's own
          // status is checked on its own.
          const text = message.text();
          const expected = /Failed to load resource.*\b40[13]\b/.test(text);
          if (message.type() === "error" && !expected) errors.push(`console: ${text}`);
        });
        const response = yield* attempt(`open ${route.id}`, () =>
          page.goto(pathIn(route, locale), { timeout: NAVIGATION_TIMEOUT_MS }),
        );
        yield* attempt("wait for the network", () =>
          page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS }).catch(() => undefined),
        );
        yield* settle(page, SETTLE_MS);
        const status = response?.status() ?? 0;
        const pageError = (detail: string): Finding => ({
          route: route.id,
          rule: "page-error",
          element: "html",
          detail,
          locale,
          width: widths[0]!,
          theme: "light",
          box: { x: 0, y: 0, width: 0, height: 0 },
        });
        if (status >= 400) {
          result.findings.push(pageError(`answered ${status}`));
        }
        const readText = attempt("read the page", () =>
          page.evaluate(() => document.body.innerText.trim()),
        );
        // Vite optimises a dependency the first time a page needs it and reloads that page; a
        // page caught in that reload is blank, so it gets one more load.
        if ((yield* readText) === "") {
          yield* attempt(`reload ${route.id}`, () =>
            page.reload({ timeout: NAVIGATION_TIMEOUT_MS, waitUntil: "networkidle" }),
          );
          yield* settle(page, SETTLE_MS);
        }
        if ((yield* readText) === "") {
          result.findings.push(pageError(`blank page at ${page.url()}`));
        }
        // Measurements in a fallback font differ from the real page's by a pixel or two. A face
        // loads only once text asks for it, so `check` alone can run ahead of a slow download:
        // ask for the face and wait for it, then check.
        const fontLoaded = yield* attempt("load the font", () =>
          page.evaluate(
            async ({ family, timeout }) => {
              const loading = document.fonts.load(`16px "${family}"`);
              const waited = new Promise((resolve) => setTimeout(resolve, timeout));
              await Promise.race([loading, waited]);
              return document.fonts.check(`16px "${family}"`);
            },
            { family: APP_FONT, timeout: FONT_TIMEOUT_MS },
          ),
        );
        if (!fontLoaded) {
          result.findings.push(pageError(`${APP_FONT} did not load`));
        }

        for (const width of widths) {
          const height = width === DESKTOP_WIDTH ? DESKTOP_HEIGHT : PHONE_HEIGHT;
          yield* attempt("resize", () => page.setViewportSize({ width, height }));
          for (const theme of THEMES) {
            yield* setTheme(page, theme);
            yield* settle(page, RESETTLE_MS);
            const measured = yield* attempt(`measure ${route.id}`, () =>
              page.evaluate(measurePage),
            );
            const overflow = yield* attempt(`measure overflow on ${route.id}`, () =>
              page.evaluate(measureOverflow, "horizontal-scroll" as const),
            );
            const pageFindings = [...measured.findings, ...overflow];
            const findings = pageFindings.map((found: PageFinding): Finding => ({
              ...found,
              route: route.id,
              locale,
              width,
              theme,
            }));
            if (theme === "light") {
              result.layouts.set(layoutKey(route.id, locale, width), measured.layout);
            }
            const failing = findings.filter((f) => !input.baseline.has(signatureOf(f)));
            const isReference = width === REFERENCE_WIDTH;
            let shot: string | undefined;
            if (failing.length > 0 || isReference) {
              shot = fileName(route.id, locale, width, theme);
              const boxes = failing.map((f) => f.box);
              yield* screenshot(page, `${input.shotsDir}/${shot}`, boxes);
              result.screenshots++;
            }
            result.findings.push(...findings.map((f) => ({ ...f, screenshot: shot })));
          }
        }

        if (widths.includes(FOCUS_WIDTH) && locale === "en") {
          yield* attempt("resize", () =>
            page.setViewportSize({ width: FOCUS_WIDTH, height: PHONE_HEIGHT }),
          );
          yield* setTheme(page, "light");
          const focus = yield* walkFocus(page, route.id, locale);
          result.findings.push(...focus.found);
          result.focusStops.set(route.id, focus.stops);
        }
        // Last, because it changes the page: a long unbreakable word in every heading and
        // paragraph, as a long name or a translation brings, must wrap, not widen the page.
        if (widths.includes(STRESS_WIDTH)) {
          yield* attempt("resize", () =>
            page.setViewportSize({ width: STRESS_WIDTH, height: PHONE_HEIGHT }),
          );
          yield* setTheme(page, "light");
          yield* attempt("append long words", () =>
            page.evaluate(appendLongWords, STRESS_WORD_LENGTH),
          );
          yield* settle(page, RESETTLE_MS);
          const stressed = yield* attempt(`measure ${route.id} with long words`, () =>
            page.evaluate(measureOverflow, "long-word-overflow" as const),
          );
          const toFinding = (found: PageFinding): Finding => ({
            ...found,
            route: route.id,
            locale,
            width: STRESS_WIDTH,
            theme: "light",
          });
          result.findings.push(...stressed.map(toFinding));
        }
        result.findings.push(...errors.map((message) => pageError(message.slice(0, 200))));
      }),
    (page) => Effect.promise(() => page.close()),
  );

// Pixels a skeleton's box may differ from the loaded one's.
const SKELETON_TOLERANCE = 1;

const differs = (a: Box, b: Box, withHeight: boolean): boolean =>
  Math.abs(a.x - b.x) > SKELETON_TOLERANCE ||
  Math.abs(a.width - b.width) > SKELETON_TOLERANCE ||
  (withHeight && Math.abs(a.height - b.height) > SKELETON_TOLERANCE);

const describeBox = (box: Box, withHeight: boolean): string =>
  `x ${box.x}/w ${box.width}${withHeight ? `/h ${box.height}` : ""}`;

/** Where a skeleton's part leaves the shape of the loaded page, as element and detail. */
const partShift = (
  part: SkeletonPart,
  skeleton: Layout,
  loaded: Layout,
): { readonly element: string; readonly detail: string; readonly box: Box } | null => {
  if (part === "columns") {
    if (skeleton.columns.length !== loaded.columns.length) {
      const counts = `${skeleton.columns.length - 1} columns, loaded ${loaded.columns.length - 1}`;
      return { element: "main", detail: counts, box: skeleton.columns[0] ?? EMPTY_BOX };
    }
    const index = skeleton.columns.findIndex((box, i) => differs(box, loaded.columns[i]!, false));
    if (index === -1) return null;
    const element = index === 0 ? "main" : `main > :nth-child(${index})`;
    const mine = skeleton.columns[index]!;
    const theirs = loaded.columns[index]!;
    const detail = `${describeBox(mine, false)}, loaded ${describeBox(theirs, false)}`;
    return { element, detail, box: mine };
  }
  const selectors = {
    band: ".room-band",
    firstRow: "[data-slot=row]",
    firstTile: ".tile-grid > li",
  };
  const withHeight = part !== "band";
  const mine = skeleton[part];
  const theirs = loaded[part];
  if (mine === null && theirs === null) return null;
  if (mine === null || theirs === null) {
    const missing = mine === null ? "the skeleton has none" : "the loaded page has none";
    return { element: selectors[part], detail: missing, box: mine ?? EMPTY_BOX };
  }
  if (!differs(mine, theirs, withHeight)) return null;
  const detail = `${describeBox(mine, withHeight)}, loaded ${describeBox(theirs, withHeight)}`;
  return { element: selectors[part], detail, box: mine };
};

const EMPTY_BOX: Box = { x: 0, y: 0, width: 0, height: 0 };

const skeletonFindings = (layouts: ReadonlyMap<string, Layout>): Array<Finding> =>
  SKELETON_PAIRS.flatMap((pair) =>
    LOCALES.flatMap((locale) =>
      [...PHONE_WIDTHS, DESKTOP_WIDTH].flatMap((width): Array<Finding> => {
        const skeleton = layouts.get(layoutKey(pair.skeleton, locale, width));
        const loaded = layouts.get(layoutKey(pair.loaded, locale, width));
        if (skeleton === undefined || loaded === undefined) return [];
        return pair.parts.flatMap((part): Array<Finding> => {
          const shift = partShift(part, skeleton, loaded);
          if (shift === null) return [];
          return [
            {
              route: pair.skeleton,
              rule: "skeleton-shift",
              element: shift.element,
              detail: `${shift.detail} (${pair.loaded})`,
              locale,
              width,
              theme: "light",
              box: shift.box,
            },
          ];
        });
      }),
    ),
  );

// A page the audit could not open or measure fails as that page, not the whole run.
const recordFailure = (visit: Visit, width: number, result: VisitResult) => (error: AuditFailed) =>
  Effect.sync(() => {
    result.findings.push({
      route: visit.route.id,
      rule: "page-error",
      element: "html",
      detail: error.message.slice(0, 200),
      locale: visit.locale,
      width,
      theme: "light",
      box: { x: 0, y: 0, width: 0, height: 0 },
    });
  });

/** Opens every route in both languages on phones and a desktop, in both themes. */
export const runAudit = (input: AuditInput) =>
  Effect.acquireUseRelease(
    attempt("launch Chromium", () => chromium.launch()),
    (browser) =>
      Effect.gen(function* () {
        const contexts = new Map<string, BrowserContext>();
        const contextFor = (device: Device, signedIn: boolean, locale: Locale) =>
          Effect.gen(function* () {
            const key = contextKey(device, signedIn, locale);
            const existing = contexts.get(key);
            if (existing !== undefined) return existing;
            const opened = yield* openContext(browser, input, device, signedIn, locale);
            contexts.set(key, opened);
            return opened;
          });
        const result: VisitResult = {
          findings: [],
          layouts: new Map(),
          focusStops: new Map(),
          screenshots: 0,
        };
        const visits = input.routes.flatMap((route) =>
          LOCALES.map((locale) => ({ route, locale })),
        );
        // Contexts are opened up front, one at a time, so parallel visits share them.
        for (const visit of visits) {
          yield* contextFor("phone", visit.route.signedIn, visit.locale);
          yield* contextFor("desktop", visit.route.signedIn, visit.locale);
        }
        yield* Effect.forEach(
          visits,
          (visit) =>
            Effect.gen(function* () {
              const phone = yield* contextFor("phone", visit.route.signedIn, visit.locale);
              const desktop = yield* contextFor("desktop", visit.route.signedIn, visit.locale);
              yield* auditOnDevice(phone, visit, PHONE_WIDTHS, input, result).pipe(
                Effect.catchTag("AuditFailed", recordFailure(visit, PHONE_WIDTHS[0], result)),
              );
              yield* auditOnDevice(desktop, visit, [DESKTOP_WIDTH], input, result).pipe(
                Effect.catchTag("AuditFailed", recordFailure(visit, DESKTOP_WIDTH, result)),
              );
            }),
          { concurrency: CONCURRENCY, discard: true },
        );
        result.findings.push(...skeletonFindings(result.layouts));
        return {
          findings: result.findings,
          screenshots: result.screenshots,
          focusStops: Object.fromEntries(result.focusStops),
        } satisfies AuditResult;
      }),
    (browser) => Effect.promise(() => browser.close()),
  );
