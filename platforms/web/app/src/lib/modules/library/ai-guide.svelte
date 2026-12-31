<script lang="ts">
  import { ChevronDown, Sparkles } from "@lucide/svelte";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";

  const points = $derived([
    { label: m.ai_guide_makes_label(), text: m.ai_guide_makes({ name: boardName() }) },
    { label: m.ai_guide_where_label(), text: m.ai_guide_where() },
    { label: m.ai_guide_fix_label(), text: m.ai_guide_fix() },
    { label: m.ai_guide_limits_label(), text: m.ai_guide_limits() },
  ]);
</script>

<!-- Closed by default: it answers "what is this?" for a newcomer and stays out of a regular's
     way. A native disclosure, so it opens with the keyboard and a screen reader as is. -->
<details class="ai-guide">
  <summary class="ai-guide__toggle">
    <Sparkles aria-hidden="true" />
    <span>{m.ai_guide_title()}</span>
    <ChevronDown aria-hidden="true" class="ai-guide__chevron" />
  </summary>
  <dl class="ai-guide__points">
    {#each points as point (point.label)}
      <div>
        <dt>{point.label}</dt>
        <dd>{point.text}</dd>
      </div>
    {/each}
  </dl>
</details>

<style>
  /* An optional helper: the quiet well of a dashed Section, not a raised card. */
  .ai-guide {
    border-radius: var(--card-radius);
    background: var(--color-fill);
  }

  .ai-guide__toggle {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    min-height: var(--control-height-md);
    padding: var(--space-2) var(--card-padding);
    font-weight: var(--font-weight-medium);
    cursor: pointer;
    list-style: none;
    border-radius: var(--card-radius);
  }

  .ai-guide__toggle::-webkit-details-marker {
    display: none;
  }

  .ai-guide__toggle :global(svg) {
    width: 1.125rem;
    height: 1.125rem;
    flex-shrink: 0;
  }

  .ai-guide__toggle span {
    flex: 1;
  }

  .ai-guide :global(.ai-guide__chevron) {
    color: var(--color-foreground-muted);
    transition: transform var(--duration-fast) var(--ease-standard);
  }

  .ai-guide[open] :global(.ai-guide__chevron) {
    transform: rotate(180deg);
  }

  @media (hover: hover) and (pointer: fine) {
    .ai-guide__toggle:hover {
      background: var(--color-fill);
    }
  }

  .ai-guide__points {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: var(--space-2) var(--card-padding) var(--card-padding);
  }

  @media (min-width: 768px) {
    .ai-guide__points {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: var(--space-8);
    }
  }

  dt {
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
  }

  dd {
    margin: var(--space-1) 0 0;
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }
</style>
