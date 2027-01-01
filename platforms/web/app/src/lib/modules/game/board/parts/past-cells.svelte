<script lang="ts">
  import { untrack } from "svelte";
  import type { BoardReviewEntry } from "@partyround/game-board";
  import { signedPoints } from "@partyround/display-model";
  import * as Dialog from "@partyround/ui/dialog";
  import { Row, RowList } from "@partyround/ui/row";
  import { Score } from "@partyround/ui/score";
  import { Section } from "@partyround/ui/section";
  import { HistoryPill } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";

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
          <Section level={3} variant="plain" class="past-cell-card">
            <div class="past-cell">
              <span class="past-cell__eyebrow">
                {m.game_history_board_cell({
                  round: entry.round,
                  theme: entry.theme,
                  value: entry.value,
                })}
              </span>
              <p class="past-cell__text">{entry.question}</p>
            </div>
            <RowList>
              <Row title={m.game_history_answer()} detail={entry.answer} wrapDetail />
              {#each entry.attempts as attempt, index (index)}
                <Row title={attempt.player.name} class={attempt.player.isYou ? "is-you" : undefined}>
                  {#snippet trailing()}
                    <span class={["past-cell__points", { "is-right": attempt.points > 0 }]}>
                      <Score value={signedPoints(attempt.points)} />
                    </span>
                  {/snippet}
                </Row>
              {:else}
                <Row title={m.game_history_no_attempts()} muted />
              {/each}
            </RowList>
          </Section>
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

  .past-cell {
    display: grid;
    gap: var(--space-1);
  }

  .past-cell__eyebrow {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-caption--line-height);
    overflow-wrap: break-word;
  }

  /* The question whole, however long: it wraps between words, never inside one. */
  .past-cell__text {
    margin: 0;
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
    overflow-wrap: break-word;
    hyphens: manual;
  }

  /* Answers and names are titles, not running text: they break between words, never inside. */
  :global(.past-cell-card li) {
    hyphens: manual;
  }

  .past-cell__points {
    font-weight: var(--font-weight-semibold);
  }

  .past-cell__points.is-right {
    color: var(--color-success);
  }

  :global(.past-cells .is-you) {
    font-weight: var(--font-weight-semibold);
  }
</style>
