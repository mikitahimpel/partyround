<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import X from "@lucide/svelte/icons/x";
  import { boardActions, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { signedPoints } from "@partyround/display-model";
  import { Section } from "@partyround/ui/section";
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
  {#if model.upcoming !== null}
    <Section title={m.game_board_final_judge_next({ name: model.upcoming.player.name })} level={3}>
      <p class="judging__response">{responseText(model.upcoming.response)}</p>
      <p class="judging__note">{m.game_board_final_wager({ amount: model.upcoming.wager })}</p>
    </Section>
  {/if}
  {#if model.verdicts.length > 0}
    <ul class="verdicts">
      {#each model.verdicts as verdict (verdict.player.id)}
        <li>
          <span class="verdicts__name">{verdict.player.name}</span>
          <span>{responseText(verdict.response)}</span>
          <span class={["verdicts__points", !verdict.correct && "is-negative"]}>
            {signedPoints(verdict.correct ? verdict.wager : -verdict.wager)}
          </span>
        </li>
      {/each}
    </ul>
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
  .judging__response {
    margin: 0;
    font-size: var(--text-title-3);
    font-weight: var(--font-weight-semibold);
  }

  .judging__note {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  .verdicts {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .verdicts li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr) auto;
    gap: var(--space-2);
  }

  .verdicts__name {
    font-weight: var(--font-weight-semibold);
  }

  .verdicts__points {
    font-variant-numeric: tabular-nums;
  }

  .verdicts__points.is-negative {
    color: var(--color-danger-text);
  }
</style>
