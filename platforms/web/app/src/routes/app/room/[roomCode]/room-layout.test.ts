import { describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { Option } from "effect";
import { createdRoomAtom } from "@partyround/client-session";
import type { Room } from "@partyround/schema";
import { page } from "$app/state";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry } from "$lib/core/test-registry.test-support";
import RoomLayout from "./+layout.svelte";

const ROOM_CODE = "ABC123";

const room = {
  id: "r1",
  code: ROOM_CODE,
  name: "Friday night",
  mode: "quiz",
  status: "created",
  maxPlayers: 8,
  createdBy: "host-1",
  coverImageUrl: null,
  settings: { maxPlayers: 8 },
} as unknown as Room;

// The live room's own layout, not a /dev preview: a room that has arrived renders its bar and
// its sheet, so a piece the layout uses but never imports fails here, not in a guest's room.
describe("the live room layout", () => {
  test("renders a room that has arrived, its bar and its ⋯", () => {
    (page as { params: Record<string, string> }).params = { roomCode: ROOM_CODE };
    // The room's own fetch never answers: the room comes from the create, as when a host opens it.
    const { registry } = makeTestRegistry(() => new Promise<Response>(() => {}));
    registry.set(createdRoomAtom(ROOM_CODE), Option.some(room));
    const children = createRawSnippet(() => ({ render: () => "<p>stage</p>" }));

    render(RegistryScope, {
      props: { registry, component: RoomLayout, innerProps: { children } },
    });

    expect(screen.getByRole("heading", { name: "Friday night" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Room: name, steps and leaving" })).toBeTruthy();
  });
});
