<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import X from "@lucide/svelte/icons/x";
  import { boardActions, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { Score } from "@partyround/ui/score";
  import { signedPoints } from "@partyround/display-model";
  import { Row, RowList } from "@partyround/ui/row";
  import { Value } from "@partyround/ui/value";
  import { haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import PhaseFrame from "../parts/phase-frame.svelte";
  import QuestionCard from "../parts/question-card.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "FinalJudging" }>;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, isSending, onAction }: Props = $props();

  const responseText = (response: string) => (response === "" ? m.game_board_no_answer() : response);

  function judge(correct: boolean) {
    haptic(correct ? "success" : "failure");
    onAction(boardActions.judgeFinal(correct));
  }
</script>

<PhaseFrame
  title={m.game_board_final_judging()}
  isHost={model.role === "host"}
  scores={model.scores}
>
  <QuestionCard prompt={model.prompt} answer={model.answer} />
  <!-- The answer to judge reads like the correct one above it: a label and a value, the
       wager its quiet meta. Judged answers are compact rows, like the scores. -->
  {#if model.upcoming !== null}
    <div class="judging__upcoming">
      <Value label={m.game_board_final_judge_next({ name: model.upcoming.player.name })} size="lg">
        {responseText(model.upcoming.response)}
      </Value>
      <p class="judging__note">{m.game_board_final_wager({ amount: model.upcoming.wager })}</p>
    </div>
  {/if}
  {#if model.verdicts.length > 0}
    <RowList compact>
      {#each model.verdicts as verdict (verdict.player.id)}
        <Row title={verdict.player.name} detail={responseText(verdict.response)}>
          {#snippet trailing()}
            <span class={["verdicts__points", !verdict.correct && "is-negative"]}>
              <Score value={signedPoints(verdict.correct ? verdict.wager : -verdict.wager)} />
            </span>
          {/snippet}
        </Row>
      {/each}
    </RowList>
  {/if}
  {#snippet actions()}
    {#if model.canJudge}
      <Button variant="outline" size="lg" disabled={isSending} onclick={() => judge(false)}>
        <X />
        {m.game_board_wrong()}
      </Button>
      <Button size="lg" disabled={isSending} onclick={() => judge(true)}>
        <Check />
        {m.game_board_correct()}
      </Button>
    {/if}
  {/snippet}
</PhaseFrame>

<style>
  .judging__upcoming {
    display: grid;
    gap: var(--space-1);
  }

  .judging__note {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .verdicts__points {
    font-weight: var(--font-weight-semibold);
    font-variant-numeric: tabular-nums;
  }

  .verdicts__points.is-negative {
    color: var(--color-danger-text);
  }
</style>
