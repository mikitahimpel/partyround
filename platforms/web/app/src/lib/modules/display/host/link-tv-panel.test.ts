import { describe, expect, test } from "vitest";
import { Option } from "effect";
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { credentialsAtom } from "@partyround/client-session";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry, type FakeFetch } from "$lib/core/test-registry.test-support";
import LinkTvPanel from "./link-tv-panel.svelte";

const HOST = { userId: "host-1", token: null };
// Guest tokens carry this prefix; the client reads it to tell a guest apart.
const GUEST = { userId: "guest-1", token: "prg.payload.signature" };

const problem = (status: number, tag: string, message: string) =>
  Response.json({ _tag: tag, message }, { status });

const renderPanel = (
  initialCode: string,
  respond: FakeFetch,
  credentials: { readonly userId: string; readonly token: string | null } = HOST,
) => {
  const test = makeTestRegistry(respond);
  test.registry.set(credentialsAtom, Option.some(credentials));
  render(RegistryScope, {
    props: { registry: test.registry, component: LinkTvPanel, innerProps: { initialCode } },
  });
  return test;
};

const linkButton = () => screen.getByRole("button", { name: "Link TV" });

describe("LinkTvPanel", () => {
  test("links the TV with the code from its QR", async () => {
    const linked = { displayId: "d-1", linkedAt: 1, roomCode: null };
    const { requests } = renderPanel("abc234", () => Response.json(linked));
    expect((screen.getByLabelText("Code on the TV") as HTMLInputElement).value).toBe("ABC234");
    await fireEvent.click(linkButton());
    await waitFor(() =>
      expect(screen.getByText("Linked. Your TV now follows the room you open.")).toBeTruthy(),
    );
    expect(requests[0]).toMatchObject({ method: "POST", body: { code: "ABC234" } });
    expect(requests[0]!.url).toMatch(/\/display-links$/);
  });

  test("waits for a whole code before it lets the host link", async () => {
    renderPanel("", () => Response.json({}));
    expect((linkButton() as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.input(screen.getByLabelText("Code on the TV"), { target: { value: "abc 2" } });
    expect((linkButton() as HTMLButtonElement).disabled).toBe(true);
  });

  test("asks for a new code when the TV's code expired", async () => {
    renderPanel("ABC234", () => problem(404, "NotFound", "Pairing code not found"));
    await fireEvent.click(linkButton());
    await waitFor(() =>
      expect(
        screen.getByText(
          "That code expired or was already used. Ask the TV for a new one in Settings.",
        ),
      ).toBeTruthy(),
    );
  });

  test("tells a guest to sign up or log in instead of linking", () => {
    const { requests } = renderPanel("ABC234", () => Response.json({}), GUEST);
    expect(
      screen.getByText(
        "A guest account can't link a TV. Sign up or log in, then scan the code again.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign up" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Log in" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Link TV" })).toBeNull();
    expect(requests).toHaveLength(0);
  });

  test("shows the guest message when the server refuses the account", async () => {
    renderPanel("ABC234", () => problem(403, "Forbidden", "Sign in with an account to link a TV"));
    await fireEvent.click(linkButton());
    await waitFor(() => expect(screen.getByRole("link", { name: "Sign up" })).toBeTruthy());
  });
});
