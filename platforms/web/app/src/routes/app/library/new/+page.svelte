<script lang="ts">
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { page } from "$app/state";
  import { getLocale } from "$lib/paraglide/runtime";
  import { offeredGame } from "$lib/modules/game-catalog";
  import { ClaudeOffer } from "$lib/modules/claude";
  import {
    AiGuide,
    gameLabel,
    GameProp,
    libraryStarters,
    PackInterviewScreen,
  } from "$lib/modules/library";
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";

  const gameId = $derived(offeredGame(page.url.searchParams.get("game")));
  const starters = libraryStarters();
  const language = getLocale() === "ru" ? "ru" : "en";
</script>

<svelte:head>
  <title>{m.library_new_head_title()}</title>
</svelte:head>

<!-- The conversation and its brief sit side by side, so a chosen game gets the full width. -->
<AppPage width={gameId === undefined ? "narrow" : "wide"}>
  {#if gameId}
    {#key gameId}
      <PackInterviewScreen
        {gameId}
        locale={language}
        title={m.library_new_pack_for({ game: gameLabel(gameId) })}
        backHref="/app/library"
        backLabel={m.library_back()}
      />
    {/key}
    <!-- One closed row under the chat and brief: the stage keeps its height, and a newcomer
         can still ask what the helper does. -->
    <AiGuide />
  {:else}
    <AppPageHeader
      eyebrow={m.library_eyebrow()}
      title={m.library_new_pack()}
      backHref="/app/library"
      backLabel={m.library_back()}
    />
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
    <ClaudeOffer />
  {/if}
</AppPage>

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

  /* The game's picture sits the media inset from the tile's corner, concentric with it. */
  .game :global(.game-prop) {
    border-radius: var(--card-media-radius);
  }

  .game {
    display: grid;
    gap: var(--space-3);
    padding: var(--card-media-inset) var(--card-media-inset) var(--space-4);
    color: var(--color-foreground);
    font-size: var(--text-title-3);
    font-weight: var(--text-title-3--font-weight);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--card-radius);
    transition: border-color var(--duration-fast) var(--ease-standard);
  }

  .game__name {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  @media (hover: hover) and (pointer: fine) {
    .game:hover {
      border-color: var(--color-border-strong);
    }
  }
</style>
