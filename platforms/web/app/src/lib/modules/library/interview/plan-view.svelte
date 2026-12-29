<script lang="ts">
  import type { Snippet } from "svelte";
  import { contentFor } from "@partyround/games";
  import type { PackDraft } from "@partyround/protocol-library";
  import { Badge } from "@partyround/ui/badge";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "../game-prop.svelte";
  import { packSizeLabel } from "../pack-size";
  import DeckPlan from "./deck-plan.svelte";
  import { planContent } from "./plan-content";
  import QuizPlan from "./quiz-plan.svelte";
  import RolesPlan from "./roles-plan.svelte";

  type Props = { plan: PackDraft; updated: boolean; actions: Snippet };

  let { plan, updated, actions }: Props = $props();

  // The plan shows in the side panel on a desk and inside the chat on a phone.
  const titleId = $props.id();

  const LANGUAGE_NAMES = { en: "English", ru: "Русский" } as const;

  const body = $derived(planContent(plan));
  const summary = $derived(contentFor(plan.gameId).summarize(plan.content));
  const theme = $derived(body.gameId === "who-am-i" ? body.content.theme : undefined);
  const meta = $derived(
    [LANGUAGE_NAMES[plan.language], packSizeLabel(summary.count, summary.unit), theme]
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

  <div class="plan__body">
    {#if body.gameId === "quiz"}
      <p class="plan__hint">{m.library_plan_quiz_hint()}</p>
      <QuizPlan content={body.content} />
    {:else if body.gameId === "who-am-i"}
      <p class="plan__hint">{m.library_plan_roles_hint()}</p>
      <RolesPlan content={body.content} />
    {:else}
      <DeckPlan content={body.content} />
    {/if}
  </div>

  <footer class="plan__actions">{@render actions()}</footer>
</article>

<style>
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
