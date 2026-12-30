<script lang="ts">
  import type { Snippet } from "svelte";
  import { fromAtom, getAtomRegistry } from "@partyround/atom-svelte";
  import { planExpandedAtom } from "@partyround/client-session";
  import { contentFor } from "@partyround/games";
  import type { PackDraft } from "@partyround/protocol-library";
  import { Badge } from "@partyround/ui/badge";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";
  import { packLanguageLabel, packSizeLabel } from "../pack-size";
  import BoardPlan from "./board-plan.svelte";
  import DeckPlan from "./deck-plan.svelte";
  import { planContent } from "./plan-content";
  import QuizPlan from "./quiz-plan.svelte";
  import RolesPlan from "./roles-plan.svelte";

  type Props = {
    plan: PackDraft;
    updated: boolean;
    /** Edit and save; left out where the page puts them elsewhere (the phone's bottom bar). */
    actions?: Snippet;
    /** Shows the first few items and a "See all" row, for the plan as a card in the chat. */
    preview?: boolean;
  };

  let { plan, updated, actions, preview = false }: Props = $props();

  // The plan shows in the side panel on a desk and inside the chat on a phone.
  const titleId = $props.id();
  const registry = getAtomRegistry();
  const expandedAtom = $derived(planExpandedAtom(plan.gameId));
  const expanded = $derived(fromAtom(expandedAtom));
  const collapsed = $derived(preview && !expanded.current);

  const body = $derived(planContent(plan));
  const summary = $derived(contentFor(plan.gameId).summarize(plan.content));
  const theme = $derived(body.gameId === "who-am-i" ? body.content.theme : undefined);
  const meta = $derived(
    [packLanguageLabel(plan.language), packSizeLabel(summary.count, summary.unit), theme]
      .filter((part) => part !== undefined && part.length > 0)
      .join(" · "),
  );
</script>

<article class="plan" aria-labelledby={titleId}>
  <header class="plan__header">
    <GameProp gameId={plan.gameId} size="sm" />
    <div class="plan__heading">
      <span class="plan__eyebrow">
        {m.library_plan_heading()}
        {#if updated}<Badge variant="accent">{m.library_plan_updated()}</Badge>{/if}
      </span>
      <h2 id={titleId} class="plan__title">{plan.title}</h2>
      <p class="plan__meta">
        {meta}
      </p>
    </div>
  </header>

  <div class={["plan__body", collapsed && "is-collapsed"]}>
    {#if body.gameId === "quiz"}
      <p class="plan__hint">{m.library_plan_quiz_hint()}</p>
      <QuizPlan content={body.content} />
    {:else if body.gameId === "who-am-i"}
      <p class="plan__hint">{m.library_plan_roles_hint()}</p>
      <RolesPlan content={body.content} />
    {:else if body.gameId === "board"}
      <p class="plan__hint">{m.library_plan_board_hint()}</p>
      <BoardPlan content={body.content} />
    {:else}
      <DeckPlan content={body.content} />
    {/if}
  </div>

  {#if collapsed}
    <button type="button" class="plan__see-all" onclick={() => registry.set(expandedAtom, true)}>
      {m.library_plan_see_all({ count: summary.count })}
    </button>
  {/if}
  {#if actions}<footer class="plan__actions">{@render actions()}</footer>{/if}
</article>

<style>
  /* A preview keeps the first three items of a list (or a deck's first dozen words), so the
     card ends inside the conversation and the "See all" row says there is more. */
  .plan__body.is-collapsed :global(.questions > li:nth-child(n + 4)),
  .plan__body.is-collapsed :global(.roles > li:nth-child(n + 4)),
  .plan__body.is-collapsed :global(.deck__group:nth-child(n + 2)),
  .plan__body.is-collapsed :global(.deck__words > li:nth-child(n + 13)) {
    display: none;
  }

  .plan__see-all {
    min-height: var(--control-height-md);
    padding: 0;
    color: var(--color-foreground-muted);
    font: inherit;
    font-size: var(--text-body);
    font-weight: var(--font-weight-medium);
    text-align: start;
    background: none;
    border: 0;
    border-top: 1px solid var(--color-border);
    cursor: pointer;
  }

  .plan__see-all:focus-visible {
    outline: 2px solid var(--color-ring);
    outline-offset: 2px;
  }

  .plan {
    display: grid;
    gap: var(--space-4);
  }

  .plan__header {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  .plan__heading {
    display: grid;
    gap: var(--space-0_5);
    min-width: 0;
  }

  .plan__eyebrow {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-medium);
  }

  .plan__title {
    margin: 0;
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    line-height: var(--text-title-2--line-height);
    overflow-wrap: anywhere;
  }

  .plan__meta,
  .plan__hint {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
  }

  .plan__body {
    display: grid;
    gap: var(--space-3);
  }

  /* The actions stay in reach while the list scrolls under them. */
  .plan__actions {
    position: sticky;
    bottom: 0;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2_5);
    justify-content: flex-end;
    padding: var(--space-3_5) 0;
    background: var(--color-surface);
    border-top: 1px solid var(--color-border);
  }
</style>
