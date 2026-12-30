<script lang="ts">
  import { boardActions, builtInSet, MIN_PLAYERS, type BoardAction, type BoardModel } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { Field } from "@partyround/ui/field";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import { haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import PhaseFrame from "../parts/phase-frame.svelte";

  type Props = {
    model: Extract<BoardModel, { readonly _tag: "Setup" }>;
    playerCount: number;
    isSending: boolean;
    onAction: (action: BoardAction) => void;
  };

  let { model, playerCount, isSending, onAction }: Props = $props();

  const languages: ReadonlyArray<SegmentedOption> = [
    { value: "en", label: "English" },
    { value: "ru", label: "Русский" },
  ];

  const enoughPlayers = $derived(playerCount >= MIN_PLAYERS);

  // A library pack replaces the set through the room's pack picker; the language switch offers
  // the built-in set of that language.
  function pickLanguage(value: string) {
    if (value !== "en" && value !== "ru") return;
    if (model.set.locale === value) return;
    haptic("select");
    onAction(boardActions.pickSet(builtInSet(value)));
  }

  function begin() {
    haptic("commit");
    onAction(boardActions.begin());
  }
</script>

{#if model.isHost}
  <PhaseFrame
    title={m.game_board_setup_title_host()}
    detail={m.game_board_setup_copy_host({ set: model.set.title })}
    isHost
    scores={[]}
  >
    <Field id="board-language" kind="group" label={m.game_board_setup_language()}>
      {#snippet children()}
        <SegmentedControl
          options={languages}
          label={m.game_board_setup_language()}
          value={model.set.locale}
          onValueChange={pickLanguage}
        />
      {/snippet}
    </Field>
    {#if !enoughPlayers}
      <p class="setup__note">{m.game_board_setup_needs()}</p>
    {/if}
    {#snippet actions()}
      <Button size="lg" disabled={isSending || !enoughPlayers} onclick={begin}>
        {m.game_board_setup_begin()}
      </Button>
    {/snippet}
  </PhaseFrame>
{:else}
  <PhaseFrame
    title={m.game_board_setup_title_guest()}
    detail={m.game_board_setup_copy_guest()}
    isHost={false}
    scores={[]}
  >
    <p class="setup__note">{model.set.title}</p>
  </PhaseFrame>
{/if}

<style>
  .setup__note {
    margin: 0;
    color: var(--color-foreground-muted);
  }
</style>
