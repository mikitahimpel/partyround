<script lang="ts">
  import type { LobbyView } from "@partyround/client-session";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";
  import { statusLine } from "./lobby-status";

  type Props = {
    view: LobbyView;
    /** A command is on its way; the buttons wait for it. */
    busy: boolean;
    onReady: () => void;
    onStart: () => void;
  };

  let { view, busy, onReady, onStart }: Props = $props();

  const line = $derived(statusLine(view.status, view.isHost));
  const starting = $derived(view.status._tag === "Starting");
</script>

<ActionBar label={m.game_lobby_status_aria()} class="lobby-bar">
  {#snippet secondary()}
    <div class="lobby-bar__status" aria-live="polite">
      <span class="lobby-bar__title">{line.title}</span>
      <span class="lobby-bar__note">{line.note}</span>
    </div>
  {/snippet}
  {#if view.needsReady}
    <Button
      variant={view.isReady ? "secondary" : "default"}
      size="lg"
      disabled={busy || starting}
      aria-pressed={view.isReady}
      onclick={onReady}
    >
      {view.isReady ? m.game_lobby_status_you_not_ready() : m.game_lobby_ready_button()}
    </Button>
  {/if}
  {#if view.isHost}
    <Button
      size="lg"
      variant={view.isReady || !view.needsReady ? "default" : "secondary"}
      disabled={busy || !view.canStart}
      onclick={onStart}
    >
      {starting ? m.game_lobby_starting_button() : m.game_lobby_start_button()}
    </Button>
  {/if}
</ActionBar>

<style>
  /* The status takes the leading edge and the rest of the row; on a phone it sits over the
     buttons, centred, as its own line. */
  :global(.lobby-bar) {
    flex-wrap: nowrap;
  }

  :global(.lobby-bar .action-bar__secondary) {
    flex: 1;
    min-width: 0;
  }

  .lobby-bar__status {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  /* One line each, so a long name never makes the bar taller. */
  .lobby-bar__title,
  .lobby-bar__note {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .lobby-bar__title {
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  .lobby-bar__note {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  @media (max-width: 767px) {
    :global(.lobby-bar) {
      flex-wrap: wrap;
      padding: var(--space-3);
    }

    :global(.lobby-bar .action-bar__secondary) {
      flex-basis: 100%;
      justify-content: center;
    }

    .lobby-bar__status {
      text-align: center;
    }

    .lobby-bar__note {
      display: none;
    }

    :global(.lobby-bar .action-bar__primary) {
      display: grid;
      flex: 1 1 100%;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
      margin-left: 0;
    }

    :global(.lobby-bar .action-bar__primary > :only-child) {
      grid-column: 1 / -1;
    }
  }
</style>
