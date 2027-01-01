<script lang="ts">
  import { untrack } from "svelte";
  import type { ReviewEntry, RoundResult } from "@partyround/game-quiz";
  import * as Dialog from "@partyround/ui/dialog";
  import { Row, RowList } from "@partyround/ui/row";
  import { Score } from "@partyround/ui/score";
  import { Section } from "@partyround/ui/section";
  import { HistoryPill } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import PastQuestionCard from "./past-question-card.svelte";
  import { pastBlocksOf, verdictOfEntry } from "./past-questions";

  type Props = {
    /** Every question shown in the game, the latest first. */
    history: ReadonlyArray<ReviewEntry>;
    /** The results of every round already over, the latest first. */
    roundResults: ReadonlyArray<RoundResult>;
    /** Opens the sheet on arrival; /dev previews show it this way. */
    initiallyOpen?: boolean;
  };

  let { history, roundResults, initiallyOpen = false }: Props = $props();

  let open = $state(untrack(() => initiallyOpen));

  const latest = $derived(history[0]);
  const blocks = $derived(pastBlocksOf(history, roundResults));

  function pillLabel(entry: ReviewEntry) {
    const verdict = verdictOfEntry(entry);
    const number = entry.number;
    switch (verdict._tag) {
      case "Right":
        return m.game_history_pill_right({ number, points: verdict.points });
      case "Wrong":
        return m.game_history_pill_wrong({ number });
      case "NoAnswer":
        return m.game_history_pill_none({ number });
      case "Watching":
        return m.game_history_pill_watch({ number });
    }
  }

  const toneOf = (entry: ReviewEntry) => (verdictOfEntry(entry)._tag === "Right" ? "right" : "quiet");
</script>

{#if latest}
  <HistoryPill
    label={pillLabel(latest)}
    opens={m.game_history_title()}
    tone={toneOf(latest)}
    onclick={() => (open = true)}
  />

  <Dialog.Root bind:open>
    <Dialog.Content size="md" closeLabel={m.ui_close()} class="past-questions">
      <Dialog.Header>
        <Dialog.Title>{m.game_history_title()}</Dialog.Title>
      </Dialog.Header>
      <Dialog.Body class="past-questions__body">
        {#each blocks as block (block.key)}
          {#if block._tag === "Results"}
            <Section
              title={m.game_history_round_results({ round: block.result.round })}
              level={3}
              variant="plain"
            >
              <RowList compact>
                {#each block.result.standings as standing (standing.sideId)}
                  <Row title={standing.name} class={standing.isViewer ? "is-viewer" : undefined}>
                    {#snippet trailing()}
                      <Score value={standing.score} />
                    {/snippet}
                  </Row>
                {/each}
              </RowList>
            </Section>
          {:else}
            <PastQuestionCard entry={block.entry} />
          {/if}
        {/each}
      </Dialog.Body>
    </Dialog.Content>
  </Dialog.Root>
{/if}

<style>
  /* Each question is a group of its own, told apart by rhythm: no card inside the sheet. */
  :global(.ui-dialog-body.past-questions__body) {
    gap: var(--space-10);
  }

  /* A sheet of one fixed height on a phone, so it never jumps as a question is added. */
  @media (max-width: 767px) {
    :global(.ui-dialog.past-questions) {
      height: 88svh;
    }
  }

  :global(.past-questions .is-viewer) {
    font-weight: var(--font-weight-semibold);
  }
</style>
