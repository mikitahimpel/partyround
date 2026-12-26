<script lang="ts">
  import type { Seat } from "@partyround/game-core";
  import { projectWhoAmIClient, type WhoAmIView } from "@partyround/game-who-am-i";
  import * as m from "$lib/paraglide/messages";
  import { DISPLAY_VIEWER, nameOf } from "../board";
  import StageHeading from "./stage-heading.svelte";

  type Props = { view: WhoAmIView; seats: ReadonlyArray<Seat> };
  let { view, seats }: Props = $props();

  const model = $derived(projectWhoAmIClient(view, { viewer: DISPLAY_VIEWER, seats }));
  const turnName = $derived(model.turnRole ? nameOf(seats, model.turnRole.createdTo) : "");
  const title = $derived(stageTitle());

  function stageTitle() {
    if (model.phase === "Writing") return m.display_whoami_writing_title();
    if (model.phase === "Guessing") return m.display_whoami_turn({ name: turnName });
    return m.display_whoami_round_over();
  }
</script>

<section class="who">
  <StageHeading kicker={m.display_round({ round: model.round })} {title} />
  {#if model.phase === "Writing"}
    <ul class="who__pairs">
      {#each model.roles as role (role.position)}
        <li>
          <span>{nameOf(seats, role.createdBy)}</span>
          <span class="who__arrow" aria-hidden="true">→</span>
          <span>{nameOf(seats, role.createdTo)}</span>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="who__progress">
      {m.display_whoami_guessed_count({ count: model.guessedCount, total: model.roles.length })}
    </p>
    <ul class="who__cards">
      {#each model.roles as role (role.position)}
        <li class={[{ "is-turn": role === model.turnRole, "is-guessed": role.isGuessed }]}>
          <span class="who__holder">{nameOf(seats, role.createdTo)}</span>
          <span class="who__role">{role.name ?? "?"}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .who {
    display: grid;
    align-content: start;
    gap: var(--space-8);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .who__pairs {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(14em, 1fr));
    gap: var(--space-3);
  }

  .who__pairs li {
    display: flex;
    gap: var(--space-3);
    padding: 0.8em 1em;
    font-size: 1.2em;
    font-weight: 600;
    background: var(--color-fill);
    border-radius: var(--radius-lg);
  }

  .who__arrow {
    color: var(--color-foreground-subtle);
  }

  .who__progress {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 1.2em;
  }

  .who__cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12em, 1fr));
    gap: var(--space-4);
  }

  .who__cards li {
    display: grid;
    gap: var(--space-2);
    padding: 1.1em 1.2em;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    transition:
      border-color var(--duration-base) var(--ease-out),
      background var(--duration-base) var(--ease-out);
  }

  .who__cards li.is-turn {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
  }

  .who__holder {
    color: var(--color-foreground-muted);
  }

  .who__role {
    font-size: 1.6em;
    font-weight: 650;
  }

  .is-guessed .who__role {
    color: var(--color-success);
  }
</style>
