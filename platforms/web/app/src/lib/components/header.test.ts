import { render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, test } from "vitest";
import { saveCredentials } from "$lib/core";
import { guestToken, HOUR_SECONDS } from "$lib/core/guest-token.test-support";
import { makeTestRegistry } from "$lib/core/test-registry.test-support";
import HeaderTestWrapper from "./header.test-wrapper.svelte";

afterEach(() => {
  localStorage.clear();
});

describe("Header", () => {
  test("keeps accessible names on icon-only mobile actions", () => {
    render(HeaderTestWrapper);

    expect(screen.getByRole("link", { name: "Rooms" }).getAttribute("aria-label")).toBe("Rooms");
    expect(screen.getByRole("button", { name: "Sign out" }).getAttribute("aria-label")).toBe(
      "Sign out",
    );
  });

  test("offers a guest a way out of the room and a quiet sign-up, not account tools", () => {
    const { registry } = makeTestRegistry();
    saveCredentials({ userId: "guest-1", token: guestToken("Ana", HOUR_SECONDS) }, registry);

    render(HeaderTestWrapper, { props: { registry } });

    expect(screen.getByRole("button", { name: "Leave room" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create account" }).getAttribute("href")).toBe(
      "/signup",
    );
    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Rooms" })).toBeNull();
    expect(screen.getByRole("link", { name: "PartyRound" }).getAttribute("href")).toBe("/");
  });
});
