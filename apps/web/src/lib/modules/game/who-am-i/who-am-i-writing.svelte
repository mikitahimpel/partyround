<script lang="ts">
  import { PresenceRail } from "$lib/modules/game/core";
  import * as m from "$lib/paraglide/messages";
  import ActionCard from "./action-card.svelte";
  import CreateRoleView from "./create-role-view/create-role-view.svelte";
  import WhoAmIHeader from "./who-am-i-header.svelte";
  import WhoAmILayout from "./who-am-i-layout.svelte";
  import {
    assignmentOf,
    displayRound,
    isWriterDone,
    writtenCount,
    type WhoAmITable,
  } from "./who-am-i-view";

  type Props = {
    table: WhoAmITable;
    isSending: boolean;
    suggestRoles?: () => Promise<ReadonlyArray<string>>;
    onWrite: (name: string) => void;
  };

  let { table, isSending, suggestRoles, onWrite }: Props = $props();

  const STARTER_IDEAS = [
    "Beyoncé",
    "David Attenborough",
    "Serena Williams",
    "Hayao Miyazaki",
    "Frida Kahlo",
    "Lionel Messi",
  ];

  let ideas = $state<ReadonlyArray<string>>(STARTER_IDEAS);
  let ideasLoading = $state(false);

  const roles = $derived(table.model.roles);
  const assignment = $derived(assignmentOf(table));
  const target = $derived(assignment ? table.nameOf(assignment.createdTo) : "");
  const done = $derived(writtenCount(roles));
  const total = $derived(roles.length || table.players.length);
  const progress = $derived(m.game_whoami_progress_written({ done, total }));
  const round = $derived(m.game_whoami_playing_round_label({ round: displayRound(table.model) }));

  const railItems = $derived(
    table.players.map((player) => ({
      id: player.userId,
      displayName: player.displayName,
      isCurrent: player.userId === table.userId,
      isAdmin: player.isAdmin,
      state: isWriterDone(roles, player.userId),
    })),
  );

  async function moreIdeas() {
    if (suggestRoles === undefined || ideasLoading) return;
    ideasLoading = true;
    const next = await suggestRoles().catch(() => ideas);
    ideas = next.length > 0 ? next : ideas;
    ideasLoading = false;
  }
</script>

<WhoAmILayout>
  {#if table.model.hasWritten}
    <WhoAmIHeader
      eyebrow={round}
      {progress}
      title={m.game_whoami_written_title()}
      detail={m.game_whoami_written_copy()}
    />
    <ActionCard label={m.game_whoami_written_title()}>
      <div class="written">
        <span class="written__label">{m.game_whoami_written_for({ name: target })}</span>
        <strong class="written__name">{assignment?.name ?? ""}</strong>
      </div>
      <div
        class="written__bar"
        role="progressbar"
        aria-label={progress}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        style:--progress={total > 0 ? done / total : 0}
      >
        <span></span>
      </div>
    </ActionCard>
  {:else}
    <WhoAmIHeader
      eyebrow={round}
      {progress}
      title={m.game_whoami_write_title({ name: target })}
      detail={m.game_whoami_write_copy({ name: target })}
    />
    <CreateRoleView
      {isSending}
      suggestions={ideas}
      suggestionsLoading={ideasLoading}
      onMoreIdeas={suggestRoles ? moreIdeas : undefined}
      {onWrite}
    />
  {/if}

  {#snippet aside()}
    <PresenceRail mode="submitted-roles" layout="rail" items={railItems} />
  {/snippet}
</WhoAmILayout>

<style>
  .written {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }

  .written__label {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .written__name {
    color: var(--color-foreground);
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    letter-spacing: var(--text-title-2--letter-spacing);
    overflow-wrap: break-word;
  }

  .written__bar {
    height: var(--space-1_5);
    overflow: hidden;
    background: var(--color-fill);
    border-radius: var(--radius-full);
  }

  .written__bar span {
    display: block;
    width: 100%;
    height: 100%;
    background: var(--color-foreground);
    border-radius: inherit;
    transform: scaleX(var(--progress));
    transform-origin: left;
    transition: transform var(--duration-slow) var(--ease-out);
  }
</style>
