<script lang="ts">
  import type { Board } from "../board";

  let { board }: { board: Board } = $props();

  // The top three get the room's attention; everyone else is still listed below them.
  const PODIUM_SIZE = 3;
</script>

<ol class="standings">
  {#each board.entries as entry, index (entry.id)}
    <li class={[{ "is-podium": index < PODIUM_SIZE, "is-winner": index === 0 }]}>
      <span class="standings__rank">{index + 1}</span>
      <span class="standings__name">{entry.name}</span>
      <span class="standings__score">{entry.score ?? ""}</span>
    </li>
  {/each}
</ol>

<style>
  .standings {
    display: grid;
    gap: var(--space-3);
    max-width: 40em;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--space-5);
    padding: 0.7em 1.2em;
    font-size: 1.2em;
    background: var(--color-fill);
    border-radius: var(--radius-xl);
  }

  li.is-podium {
    font-size: 1.6em;
    background: var(--color-surface-raised);
    border: 1px solid var(--color-border);
  }

  li.is-winner {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
  }

  .standings__rank {
    width: 1.5em;
    color: var(--color-foreground-subtle);
    font-variant-numeric: tabular-nums;
  }

  .standings__name {
    flex: 1;
    font-weight: 650;
  }

  .standings__score {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
</style>
