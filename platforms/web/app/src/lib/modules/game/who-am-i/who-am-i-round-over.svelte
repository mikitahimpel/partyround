<script lang="ts">
  import { ArrowRight } from "@lucide/svelte";
  import { Button } from "@partyround/ui/button";
  import { PresenceRail } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import ActionCard from "./action-card.svelte";
  import RoleGrid from "./role-tile/role-grid.svelte";
  import WhoAmIHeader from "./who-am-i-header.svelte";
  import WhoAmILayout from "./who-am-i-layout.svelte";
  import { displayRound, isGuessedBy, type WhoAmITable } from "./who-am-i-view";

  type Props = {
    table: WhoAmITable;
    isAdmin: boolean;
    isSending: boolean;
    onNextRound: () => void;
  };

  let { table, isAdmin, isSending, onNextRound }: Props = $props();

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

  <ActionCard>
    <div class="round-over__next">
      {#if isAdmin}
        <p class="round-over__text">{m.game_whoami_ended_reveal_copy()}</p>
        <Button size="lg" disabled={isSending} onclick={onNextRound}>
          {m.game_whoami_next_round()}
          <ArrowRight aria-hidden="true" />
        </Button>
      {:else}
        <p class="round-over__text" role="status">{m.game_whoami_round_over_waiting()}</p>
      {/if}
    </div>
  </ActionCard>

  <RoleGrid {table} settled={true} />

  {#snippet aside()}
    <PresenceRail mode="revealed" layout="rail" items={railItems} />
  {/snippet}
</WhoAmILayout>

<style>
  .round-over__next {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
  }

  .round-over__text {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  @media (max-width: 639px) {
    .round-over__next {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
