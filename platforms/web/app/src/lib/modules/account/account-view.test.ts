import { describe, expect, it } from "vitest";
import { Cause } from "effect";
import type { AccountSignIn } from "@partyround/protocol-auth";
import { AuthFailed } from "$lib/core";
import { accountFailureOf, accountViewOf } from "./account-view";
import { linkOutcomeOf, linkReturnUrls } from "./link-return";

const NOW = 1_800_000_000_000;

const signIn = (overrides: Partial<AccountSignIn> = {}): AccountSignIn => ({
  email: "sam@example.com",
  emailVerified: true,
  methods: [{ id: "a-password", provider: "password" }],
  recentSignInEndsAt: NOW + 60_000,
  googleAvailable: true,
  emailAvailable: true,
  ...overrides,
});

describe("accountViewOf", () => {
  it("offers Google to a password account and keeps its only method", () => {
    const view = accountViewOf(signIn(), NOW);

    expect(view.rows).toEqual([
      { provider: "password", methodId: "a-password", canUnlink: false },
      { provider: "google", methodId: null, canUnlink: false },
    ]);
    expect(view.canLinkGoogle).toBe(true);
    expect(view.canSetPassword).toBe(false);
    expect(view.lastMethod).toBe(true);
  });

  it("offers a password to a Google account", () => {
    const view = accountViewOf(signIn({ methods: [{ id: "a-google", provider: "google" }] }), NOW);

    expect(view.canSetPassword).toBe(true);
    expect(view.canLinkGoogle).toBe(false);
  });

  it("lets either method go once both are linked", () => {
    const methods = [
      { id: "a-password", provider: "password" as const },
      { id: "a-google", provider: "google" as const },
    ];
    const view = accountViewOf(signIn({ methods }), NOW);

    expect(view.rows.every((row) => row.canUnlink)).toBe(true);
    expect(view.lastMethod).toBe(false);
  });

  it("hides Google where it is not configured, unless it is already linked", () => {
    const off = accountViewOf(signIn({ googleAvailable: false }), NOW);

    expect(off.rows.map((row) => row.provider)).toEqual(["password"]);
    expect(off.canLinkGoogle).toBe(false);
  });

  it("closes the window for changes when the recent sign-in is over", () => {
    expect(accountViewOf(signIn(), NOW).recent).toBe(true);
    expect(accountViewOf(signIn({ recentSignInEndsAt: NOW }), NOW).recent).toBe(false);
  });

  it("offers the confirmation link only where mail works", () => {
    expect(accountViewOf(signIn({ emailVerified: false }), NOW).canConfirmEmail).toBe(true);
    const noMail = signIn({ emailVerified: false, emailAvailable: false });
    expect(accountViewOf(noMail, NOW).canConfirmEmail).toBe(false);
  });
});

describe("accountFailureOf", () => {
  it("tells a stale session from other failures", () => {
    const stale = Cause.fail({ _tag: "RecentSignInRequired", message: "Sign in again" });
    const notFresh = Cause.fail(new AuthFailed({ message: "x", code: "SESSION_NOT_FRESH" }));

    expect(accountFailureOf(stale)).toBe("recent-sign-in");
    expect(accountFailureOf(notFresh)).toBe("recent-sign-in");
    expect(accountFailureOf(Cause.fail(new AuthFailed({ message: "x" })))).toBe("other");
  });
});

describe("link return", () => {
  it("comes back to the account screen", () => {
    const { callbackURL } = linkReturnUrls("https://partyround.day");
    expect(callbackURL).toBe("https://partyround.day/app/account?link=google");
  });

  it("reads how linking went", () => {
    const outcome = (query: string) => linkOutcomeOf(new URLSearchParams(query));

    expect(outcome("")).toBeNull();
    expect(outcome("link=google")).toBe("linked");
    expect(outcome("link=google&error=email_does_not_match")).toBe("email-mismatch");
    expect(outcome("link=google&error=account_already_linked_to_different_user")).toBe(
      "linked-elsewhere",
    );
    expect(outcome("link=google&error=invalid_code")).toBe("failed");
  });
});
