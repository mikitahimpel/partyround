<script lang="ts">
  import { Check } from "@lucide/svelte";
  import * as m from "$lib/paraglide/messages";
  import type { Board } from "./board";

  let { board }: { board: Board } = $props();

  const title = $derived(
    board.kind === "guesses" ? m.display_board_guesses() : m.display_board_scores(),
  );
</script>

{#if board.entries.length > 0}
  <section class="board">
    <h2>{title}</h2>
    <ol>
      {#each board.entries as entry, index (entry.id)}
        <li class={[{ "is-turn": entry.mark === "turn" }]}>
          {#if board.kind === "scores"}
            <span class="board__rank">{index + 1}</span>
          {/if}
          <span class="board__name">{entry.name}</span>
          {#if entry.mark === "guessed"}
            <Check class="board__check" aria-label={m.display_board_done()} />
          {/if}
          {#if entry.score !== null}
            <span class="board__score">{entry.score}</span>
          {/if}
        </li>
      {/each}
    </ol>
  </section>
{/if}

<style>
  .board {
    display: grid;
    gap: var(--space-3);
  }

  h2 {
    margin: 0;
    color: var(--color-foreground-muted);
    font-size: 0.85em;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  ol {
    display: grid;
    gap: var(--space-1_5);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: 0.55em 0.9em;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
  }

  li.is-turn {
    border-color: var(--color-accent);
    background: var(--color-accent-soft);
  }

  .board__rank {
    width: 1.4em;
    color: var(--color-foreground-subtle);
    font-variant-numeric: tabular-nums;
  }

  .board__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .board :global(.board__check) {
    width: 1.1em;
    height: 1.1em;
    color: var(--color-success);
  }

  .board__score {
    font-size: 1.2em;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
</style>
