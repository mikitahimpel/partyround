<script lang="ts">
  import { untrack } from "svelte";
  import type { BoardReviewEntry } from "@partyround/game-board";
  import * as Dialog from "@partyround/ui/dialog";
  import { HistoryPill } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import PastCellCard from "./past-cell-card.svelte";

  type Props = {
    /** Every cell shown in the game, the latest first. */
    review: ReadonlyArray<BoardReviewEntry>;
    /** The host presents and answers nothing, so the pill only points at the answer. */
    isHost: boolean;
    /** Opens the sheet on arrival; /dev previews show it this way. */
    initiallyOpen?: boolean;
  };

  let { review, isHost, initiallyOpen = false }: Props = $props();

  let open = $state(untrack(() => initiallyOpen));

  const latest = $derived(review[0]);

  function pillLabel(entry: BoardReviewEntry) {
    const number = entry.number;
    if (isHost) return m.game_history_pill_watch({ number });
    if (entry.mine === undefined) return m.game_history_pill_none({ number });
    if (entry.mine.points > 0) {
      return m.game_history_pill_right({ number, points: entry.mine.points });
    }
    return m.game_history_pill_wrong({ number });
  }

  const toneOf = (entry: BoardReviewEntry) =>
    !isHost && entry.mine !== undefined && entry.mine.points > 0 ? "right" : "quiet";
</script>

{#if latest}
  <HistoryPill
    label={pillLabel(latest)}
    opens={m.game_history_title()}
    tone={toneOf(latest)}
    onclick={() => (open = true)}
  />

  <Dialog.Root bind:open>
    <Dialog.Content size="md" closeLabel={m.ui_close()} class="past-cells">
      <Dialog.Header>
        <Dialog.Title>{m.game_history_title()}</Dialog.Title>
      </Dialog.Header>
      <Dialog.Body class="past-cells__body">
        {#each review as entry (entry.key)}
          <PastCellCard {entry} />
        {/each}
      </Dialog.Body>
    </Dialog.Content>
  </Dialog.Root>
{/if}

<style>
  /* Each question is a group of its own, told apart by rhythm: no card inside the sheet. */
  :global(.ui-dialog-body.past-cells__body) {
    gap: var(--space-10);
  }

  /* A sheet of one fixed height on a phone, so it never jumps as a cell is added. */
  @media (max-width: 767px) {
    :global(.ui-dialog.past-cells) {
      height: 88svh;
    }
  }

</style>
