<script lang="ts">
  import { PresenceRail } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import ActionCard from "./action-card.svelte";
  import GuessResult from "./guess-result.svelte";
  import GuessRoleView from "./guess-role-view/guess-role-view.svelte";
  import RoleGrid from "./role-tile/role-grid.svelte";
  import WhoAmIHeader from "./who-am-i-header.svelte";
  import WhoAmILayout from "./who-am-i-layout.svelte";
  import { displayRound, isGuessedBy, type WhoAmITable } from "./who-am-i-view";

  type Props = {
    table: WhoAmITable;
    isSending: boolean;
    onGuess: (guess: string) => void;
  };

  let { table, isSending, onGuess }: Props = $props();

  const model = $derived(table.model);
  const guesser = $derived(model.turnRole ? table.nameOf(model.turnRole.createdTo) : "");
  const round = $derived(m.game_whoami_playing_round_label({ round: displayRound(model) }));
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
  {#if model.isMyTurn}
    <WhoAmIHeader
      eyebrow={round}
      {progress}
      title={m.game_whoami_my_turn_title()}
      detail={m.game_whoami_my_turn_copy()}
    />
    {#if model.lastGuess}
      <GuessResult outcome={model.lastGuess} nextName={guesser} isMyTurn />
    {/if}
    <GuessRoleView {isSending} {onGuess} />
  {:else}
    <WhoAmIHeader
      eyebrow={round}
      {progress}
      title={m.game_whoami_their_turn_title({ name: guesser })}
      detail={m.game_whoami_their_turn_copy()}
    />
    {#if model.lastGuess}
      <GuessResult outcome={model.lastGuess} nextName={guesser} isMyTurn={false} />
    {/if}
    {#if model.turnRole?.name}
      <ActionCard label={m.game_whoami_their_role({ name: guesser })}>
        <div class="spotlight">
          <span class="spotlight__label">{m.game_whoami_their_role({ name: guesser })}</span>
          <strong class="spotlight__name">{model.turnRole.name}</strong>
        </div>
      </ActionCard>
    {/if}
  {/if}

  <RoleGrid {table} settled={false} />

  {#snippet aside()}
    <PresenceRail mode="revealed" layout="rail" items={railItems} />
  {/snippet}
</WhoAmILayout>

<style>
  .spotlight {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .spotlight__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .spotlight__name {
    color: var(--color-foreground);
    font-size: var(--text-display);
    font-weight: var(--text-display--font-weight);
    line-height: var(--text-display--line-height);
    letter-spacing: var(--text-display--letter-spacing);
    overflow-wrap: break-word;
    text-wrap: balance;
  }
</style>
