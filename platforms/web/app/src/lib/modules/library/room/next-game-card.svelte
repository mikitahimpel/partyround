<script lang="ts">
  import type { Room } from "@partyround/schema";
  import { Button } from "@partyround/ui/button";
  import { Section } from "@partyround/ui/section";
  import { Prop } from "$lib/components/prop";
  import * as m from "$lib/paraglide/messages";
  import NextGameDialog from "./next-game-dialog.svelte";

  type Props = {
    room: Room;
    isHost: boolean;
    /** The room has played a game already: the card offers the next one, not the first. */
    played: boolean;
  };

  let { room, isHost, played }: Props = $props();

  let open = $state(false);

  const title = $derived(played ? m.room_next_game_title() : m.room_first_game_title());
  const detail = $derived(
    isHost ? m.room_next_game_detail_host() : m.room_next_game_detail_guest(),
  );
</script>

<!-- Between games the room offers its next one: the host picks any game and pack in the Next
     game sheet; everyone else waits for it, seated. -->
<Section>
  <div class="next-game">
    <span class="next-game__prop"><Prop name="game-tray" size="sm" /></span>
    <div class="next-game__text">
      <h2 class="next-game__title">{title}</h2>
      <p class="next-game__detail">{detail}</p>
    </div>
  </div>
  {#if isHost}
    <Button size="lg" class="next-game__action" onclick={() => (open = true)}>
      {m.room_next_game_choose()}
    </Button>
    <NextGameDialog {room} bind:open withTrigger={false} />
  {/if}
</Section>

<style>
  .next-game {
    display: flex;
    gap: var(--space-4);
    align-items: center;
  }

  .next-game__prop {
    flex: none;
  }

  .next-game__text {
    display: grid;
    gap: var(--space-1);
    min-width: 0;
  }

  .next-game__title {
    margin: 0;
    color: var(--color-foreground);
    font-size: var(--text-headline);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-headline--line-height);
  }

  .next-game__detail {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  :global(.next-game__action) {
    width: 100%;
  }
</style>
