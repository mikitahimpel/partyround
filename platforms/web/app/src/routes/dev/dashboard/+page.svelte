<script lang="ts">
  import { page } from "$app/state";
  import { AsyncResult } from "effect/reactivity";
  import type { Room } from "@partyround/schema";
  import { DashboardView, type RoomsResult } from "$lib/modules/dashboard";

  const FIXTURE_ROOMS: ReadonlyArray<Room> = [
    fixture("r1", "FRI42K", "Friday night", "who-am-i", "open", 8, 0),
    fixture("r2", "QZ7M2P", "Office trivia", "quiz", "active", 12, 2),
    fixture("r3", "SIG9TQ", "Board game club", "who-am-i", "completed", 6, 4),
    fixture("r4", "OLD3XZ", "Birthday quiz", "quiz", "archived", 10, 3),
  ];

  const RESULTS: Record<string, RoomsResult> = {
    loading: AsyncResult.initial(true),
    error: AsyncResult.fail("Network error"),
    empty: AsyncResult.success([]),
    rooms: AsyncResult.success(FIXTURE_ROOMS),
  };

  function fixture(
    id: string,
    code: string,
    name: string,
    mode: Room["mode"],
    status: Room["status"],
    maxPlayers: number,
    gamesPlayed: number,
  ): Room {
    return {
      id,
      code,
      name,
      mode,
      status,
      maxPlayers,
      createdBy: "u1",
      coverImageUrl: null,
      settings: { maxPlayers },
      gamesPlayed,
      // An ended room's chip names this day.
      updatedAt: "2026-12-28T20:00:00Z",
    };
  }

  const state = $derived(page.url.searchParams.get("state") ?? "rooms");
  const rooms = $derived(RESULTS[state] ?? RESULTS.rooms);
</script>

<svelte:head>
  <title>Dashboard preview · {state}</title>
</svelte:head>

<div class="preview-shell">
  <DashboardView {rooms} onRetry={() => {}} />
</div>

<style>
  .preview-shell {
    min-height: 100dvh;
    background: var(--color-background);
    color: var(--color-foreground);
  }
</style>
