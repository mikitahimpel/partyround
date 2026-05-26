import { test, expect, type Page, type BrowserContext } from "@playwright/test";

// Quiz happy path (FFA): host signs up, creates a Quiz room, attendee joins, host
// configures the quiz, both answer the first question, the scoreboard renders.

const hostName = () => `quiz-host-${Date.now()}`;
const guestName = () => `quiz-guest-${Date.now()}`;
const generatePassword = () => `Pa$$w0rd-${Date.now()}`;

async function signupHost(page: Page, name: string, password: string) {
  await page.goto("/signup");
  await page.getByLabel(/name/i).fill(name);
  await page.getByLabel(/email/i).fill(`${name}@example.com`);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /create.*pass|sign up|claim/i }).click();
  await page.waitForURL(/\/app(\/.*)?$/, { timeout: 15_000 });
}

async function createQuizRoom(page: Page): Promise<string> {
  await page.goto("/app/dashboard");
  await page
    .getByLabel(/room name|stage name/i)
    .first()
    .fill("E2E Quiz");
  // Click Quiz mode button
  await page.getByRole("button", { name: /^Quiz/i }).first().click();
  // Open lobby
  await page.getByRole("button", { name: /open lobby/i }).click();
  await page.waitForURL(/\/app\/room\/create/);
  await page.getByRole("button", { name: /launch|create|start/i }).click();
  await page.waitForURL(/\/app\/room\/[A-Z0-9]+/, { timeout: 15_000 });
  const match = page.url().match(/\/app\/room\/([A-Z0-9]+)/);
  if (!match) throw new Error(`Could not extract room code from ${page.url()}`);
  return match[1];
}

async function attendeeJoin(
  context: BrowserContext,
  roomCode: string,
  name: string,
): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`/join/${roomCode}`);
  await page.getByLabel(/stage name|name/i).fill(name);
  await page.getByRole("button", { name: /enter room|join/i }).click();
  await page.waitForURL(new RegExp(`/app/room/${roomCode}`), { timeout: 15_000 });
  return page;
}

test.describe("Quiz — full FFA round", () => {
  test("host + attendee play one quiz round to the scoreboard", async ({ browser }) => {
    const hostContext = await browser.newContext();
    const attendeeContext = await browser.newContext();
    const host = await hostContext.newPage();

    const hName = hostName();
    const gName = guestName();

    await signupHost(host, hName, generatePassword());
    const code = await createQuizRoom(host);
    const guest = await attendeeJoin(attendeeContext, code, gName);

    // Lobby — both players visible
    await expect(host.getByText(gName, { exact: false })).toBeVisible({ timeout: 10_000 });

    // Ready up + start
    await host.getByRole("button", { name: /^Ready$/ }).click();
    await guest.getByRole("button", { name: /^Ready$/ }).click();
    await host.getByRole("button", { name: /Start Game/i }).click();

    // Host sees the quiz config form. Attendees see the attendee-perspective waiting copy.
    await expect(guest.getByText(/host is building the quiz/i)).toBeVisible({ timeout: 15_000 });

    // Host configures the quiz — pick easy difficulty + small question count, then generate.
    // (The form auto-fills sensible defaults; we trigger generation and accept.)
    await host
      .getByRole("button", { name: /generate|configure|build|create quiz/i })
      .first()
      .click();

    // Wait for the LLM to return + preview to render (this can take 10-30s).
    await expect(host.getByRole("button", { name: /accept|start.*round/i })).toBeVisible({
      timeout: 60_000,
    });
    await host.getByRole("button", { name: /accept|start.*round/i }).click();

    // Both players now see the playing phase
    await expect(
      host
        .getByRole("button")
        .filter({ hasText: /^[A-Z]/i })
        .first(),
    ).toBeVisible({
      timeout: 15_000,
    });

    // Each player picks an answer (any option — we just verify state advances)
    const hostFirstOption = host
      .getByRole("button")
      .filter({ hasText: /^[A-Za-z]/ })
      .first();
    await hostFirstOption.click();
    const hostSubmit = host.getByRole("button", { name: /submit answer|answer/i });
    if (await hostSubmit.isVisible().catch(() => false)) await hostSubmit.click();

    const guestFirstOption = guest
      .getByRole("button")
      .filter({ hasText: /^[A-Za-z]/ })
      .first();
    await guestFirstOption.click();
    const guestSubmit = guest.getByRole("button", { name: /submit answer|answer/i });
    if (await guestSubmit.isVisible().catch(() => false)) await guestSubmit.click();

    // After both submit on the final question, status → round-ended → scoreboard renders
    await expect(host.getByText(/scoreboard|results|round.*ended|breakdown/i)).toBeVisible({
      timeout: 30_000,
    });

    await hostContext.close();
    await attendeeContext.close();
  });
});
