<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { ActionBar } from "@partyround/ui/action-bar";
  import { RESULTS_HOLD_MS } from "@partyround/game-sdk";
  import { HoldButton, PresenceRail } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import RoleGrid from "./role-tile/role-grid.svelte";
  import WhoAmIHeader from "./who-am-i-header.svelte";
  import WhoAmILayout from "./who-am-i-layout.svelte";
  import { displayRound, isGuessedBy, type WhoAmITable } from "./who-am-i-view";

  type Props = {
    table: WhoAmITable;
    isAdmin: boolean;
    isSending: boolean;
    onNextRound: () => void;
    /** Next round marked early, for a host who holds the button down. */
    onSkip?: () => void;
  };

  let { table, isAdmin, isSending, onNextRound, onSkip = onNextRound }: Props = $props();

  const model = $derived(table.model);
  const progress = $derived(
    m.game_whoami_progress_guessed({ done: model.guessedCount, total: model.roles.length }),
  );

  const railItems = $derived(
    table.players.map((player) => ({
      id: player.userId,
      displayName: player.displayName,
      isCurrent: player.userId === table.userId,
      isAdmin: player.isAdmin,
      state: isGuessedBy(model.roles, player.userId),
    })),
  );
</script>

<WhoAmILayout>
  <WhoAmIHeader
    eyebrow={progress}
    title={m.game_whoami_round_over_title({ round: displayRound(model) })}
    detail={m.game_whoami_finished_cast_copy()}
  />

  {#if !isAdmin}
    <p class="round-over__text" role="status">{m.game_whoami_round_over_waiting()}</p>
  {/if}
  <RoleGrid {table} settled={true} />
  <!-- The host's step waits in the bar along the bottom, as on every screen of the game. -->
  {#if isAdmin}
    <ActionBar label={m.game_whoami_next_round()}>
      {#snippet secondary()}
        <p class="round-over__text">{m.game_whoami_ended_reveal_copy()}</p>
      {/snippet}
      <HoldButton
        until={model.heldUntil}
        holdMs={RESULTS_HOLD_MS}
        disabled={isSending}
        onPress={onNextRound}
        {onSkip}
      >
        {m.game_whoami_next_round()}
        <ArrowRight aria-hidden="true" />
      </HoldButton>
    </ActionBar>
  {/if}

  {#snippet aside()}
    <PresenceRail mode="revealed" layout="rail" items={railItems} />
  {/snippet}
</WhoAmILayout>

<style>
  .round-over__text {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }
</style>
