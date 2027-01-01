<script lang="ts">
  import { boardActions, builtInSet, MIN_PLAYERS, type BoardAction } from "@partyround/game-board";
  import { Button } from "@partyround/ui/button";
  import { SegmentedControl, type SegmentedOption } from "@partyround/ui/segmented-control";
  import { Mark } from "$lib/components/mark";
  import { haptic } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import { hostlessActions, type HostlessAction, type SetupWithHost } from "../hostless/model";

  type Props = {
    model: SetupWithHost;
    playerCount: number;
    isSending: boolean;
    onAction: (action: BoardAction | HostlessAction) => void;
  };

  let { model, playerCount, isSending, onAction }: Props = $props();

  const languages: ReadonlyArray<SegmentedOption> = [
    { value: "en", label: "English" },
    { value: "ru", label: "Русский" },
  ];

  const hostModes: ReadonlyArray<SegmentedOption> = [
    { value: "person", label: m.game_board_setup_host_person() },
    { value: "none", label: m.game_board_setup_host_none() },
  ];

  // The host setting shows once the engine reports it; a game without it has a presenter.
  function pickHost(value: string) {
    if (value !== "person" && value !== "none") return;
    if (model.host === value) return;
    haptic("select");
    onAction(hostlessActions.setHost(value));
  }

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

<!-- Before the board opens: one block across the stage, as wide as the board that follows it,
     so the room keeps its width when the board opens. The board's token, what is
     about to happen in a line, the questions' language for the host, and the main step at the
     block's foot. A guest sees the same block, waiting. -->
<section class="setup-scene" aria-labelledby="board-setup-title">
  <Mark name="board" size="var(--setup-mark-size)" />
  <div class="setup-scene__text">
    <h2 class="setup-scene__title" id="board-setup-title">
      {model.isHost ? m.game_board_setup_title_host() : m.game_board_setup_title_guest()}
    </h2>
    <p class="setup-scene__copy">
      {#if !model.isHost}
        {m.game_board_setup_copy_guest()}
      {:else if model.host === "none"}
        {m.game_board_setup_copy_hostless({ set: model.set.title })}
      {:else}
        {m.game_board_setup_copy_host({ set: model.set.title })}
      {/if}
    </p>
  </div>

  {#if model.isHost}
    <div class="setup-scene__language">
      <span class="setup-scene__label" id="board-language">{m.game_board_setup_language()}</span>
      <SegmentedControl
        options={languages}
        size="sm"
        label={m.game_board_setup_language()}
        value={model.set.locale}
        onValueChange={pickLanguage}
      />
    </div>
    {#if model.host !== undefined}
      <div class="setup-scene__language">
        <span class="setup-scene__label">{m.game_board_setup_host()}</span>
        <SegmentedControl
          options={hostModes}
          size="sm"
          label={m.game_board_setup_host()}
          value={model.host}
          onValueChange={pickHost}
        />
      </div>
    {/if}
    <div class="setup-scene__action">
      <Button size="lg" disabled={isSending || !enoughPlayers} onclick={begin}>
        {m.game_board_setup_begin()}
      </Button>
      {#if !enoughPlayers}
        <p class="setup-scene__note">{m.game_board_setup_needs()}</p>
      {/if}
    </div>
  {:else}
    <p class="setup-scene__note">{model.set.title}</p>
  {/if}
</section>

<style>
  .setup-scene {
    --setup-mark-size: var(--space-20);
    display: grid;
    justify-items: center;
    gap: var(--space-6);
    margin-top: var(--space-6);
    padding: var(--space-10) var(--card-padding) var(--card-padding);
    text-align: center;
    background: var(--color-surface);
    border-radius: var(--card-radius-hero);
    box-shadow: var(--card-elevation-hero);
  }

  .setup-scene__text {
    display: grid;
    gap: var(--space-2);
    max-width: 30rem;
  }

  .setup-scene__title {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  .setup-scene__copy {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    text-wrap: pretty;
  }

  .setup-scene__language {
    display: grid;
    justify-items: center;
    gap: var(--space-2);
  }

  .setup-scene__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    line-height: var(--text-caption--line-height);
  }

  /* The main step spans the block's foot, so it reads as the block's own. */
  .setup-scene__action {
    display: grid;
    gap: var(--space-2);
    width: 100%;
  }

  .setup-scene__note {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  @media (max-width: 479px) {
    .setup-scene {
      --setup-mark-size: var(--space-16);
      gap: var(--space-5);
      margin-top: 0;
      padding-top: var(--space-8);
      border-radius: var(--card-radius);
    }
  }
</style>
