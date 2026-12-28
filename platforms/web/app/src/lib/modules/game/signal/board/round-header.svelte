<script lang="ts">
  import type { Snippet } from "svelte";
  import type { RoundInfo } from "@partyround/game-signal";
  import { PlayerAvatar } from "@partyround/ui/avatar";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    round: RoundInfo;
    title: string;
    copy?: string;
    aside?: Snippet;
  };

  let { round, title, copy, aside }: Props = $props();
</script>

<header class="round-header">
  <div class="round-header__meta">
    <span class="round-header__round">
      {m.game_signal_round_of({ number: round.number, total: round.totalRounds })}
    </span>
    <span class="round-header__sender">
      <PlayerAvatar name={round.sender.name} size="sm" />
      {round.sender.isYou
        ? m.game_signal_sender_you()
        : m.game_signal_sender_named({ name: round.sender.name })}
    </span>
    {#if aside}
      <span class="round-header__aside">{@render aside()}</span>
    {/if}
  </div>
  <h2 class="round-header__title">{title}</h2>
  {#if copy}
    <p class="round-header__copy">{copy}</p>
  {/if}
</header>

<style>
  .round-header {
    display: grid;
    gap: var(--space-2);
  }

  .round-header__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-4);
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .round-header__round {
    font-variant-numeric: tabular-nums;
  }

  .round-header__sender {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1_5);
    color: var(--color-foreground);
    font-weight: var(--font-weight-medium);
  }

  .round-header__aside {
    margin-left: auto;
  }

  .round-header__title {
    margin: 0;
    font-size: var(--text-title-1);
    font-weight: var(--text-title-1--font-weight);
    letter-spacing: var(--text-title-1--letter-spacing);
    line-height: var(--text-title-1--line-height);
    text-wrap: balance;
  }

  .round-header__copy {
    max-width: 52ch;
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--leading-relaxed);
  }
</style>
