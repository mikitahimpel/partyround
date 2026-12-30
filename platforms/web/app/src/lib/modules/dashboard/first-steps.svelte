<script lang="ts">
  import { Button } from "@partyround/ui/button";
  import * as m from "$lib/paraglide/messages";

  const steps = $derived([
    { title: m.dashboard_first_steps_1_title(), body: m.dashboard_first_steps_1_body() },
    { title: m.dashboard_first_steps_2_title(), body: m.dashboard_first_steps_2_body() },
    { title: m.dashboard_first_steps_3_title(), body: m.dashboard_first_steps_3_body() },
  ]);
</script>

<!-- What a host with no rooms sees: the order of things, not just one button. -->
<div class="first-steps">
  <h3 class="first-steps__title">{m.dashboard_first_steps_title()}</h3>
  <ol class="first-steps__list">
    {#each steps as step, index (step.title)}
      <li>
        <span class="first-steps__number" aria-hidden="true">{index + 1}</span>
        <span class="first-steps__text">
          <strong>{step.title}</strong>
          <span>{step.body}</span>
        </span>
      </li>
    {/each}
  </ol>
  <div class="first-steps__actions">
    <Button href="/app/library">{m.dashboard_first_steps_action()}</Button>
    <Button href="/app/room/create" variant="secondary">{m.dashboard_empty_cta()}</Button>
  </div>
</div>

<style>
  /* It stands in the rooms card's body, which already holds the card's padding. */
  .first-steps {
    display: grid;
    gap: var(--space-4);
  }

  .first-steps__title {
    margin: 0;
    font-size: var(--text-title-3);
    line-height: var(--text-title-3--line-height);
  }

  .first-steps__list {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .first-steps__list li {
    display: flex;
    gap: var(--space-3);
    align-items: flex-start;
  }

  .first-steps__number {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: var(--space-7);
    height: var(--space-7);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
    background: var(--color-fill);
    border-radius: var(--pill-radius);
  }

  .first-steps__text {
    display: grid;
    gap: var(--space-1);
  }

  .first-steps__text span {
    color: var(--color-foreground-muted);
    font-size: var(--text-callout);
    line-height: var(--text-callout--line-height);
  }

  .first-steps__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
