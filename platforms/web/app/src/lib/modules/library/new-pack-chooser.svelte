<script lang="ts">
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";
  import GameProp from "./game-prop.svelte";
  import { libraryStarters } from "./library-games";

  const starters = libraryStarters();
</script>

<!-- The games a new pack can be for, as raised cards with the game's prop on their surface. -->
<p class="choose">{m.library_choose_game()}</p>
<div class="games">
  {#each starters as starter (starter.id)}
    <a class="game" href={starter.href}>
      <GameProp gameId={starter.id} size="lg" />
      <span class="game__name">
        <Mark name={starter.id} size="var(--space-8)" />{starter.label}
      </span>
    </a>
  {/each}
</div>

<style>
  .choose {
    margin: 0;
    color: var(--color-foreground-muted);
  }

  .games {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: var(--space-3);
  }

  /* A raised card like the other prop cards: the prop on its surface, no border. */
  .game {
    display: grid;
    gap: var(--card-gap);
    padding: var(--card-padding);
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
    transition: var(--press-release);
  }

  /* The same lift and press as the landing's game cards. */
  @media (hover: hover) and (pointer: fine) {
    .game:hover {
      box-shadow: var(--card-elevation-hero);
      transform: translateY(calc(-1 * var(--space-1)));
    }
  }

  .game:active {
    box-shadow: var(--face-elevation-pressed);
    transform: scale(var(--press-scale));
    transition:
      transform var(--duration-press) var(--ease-out),
      box-shadow var(--duration-press) var(--ease-out);
  }

  .game__name {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

</style>
