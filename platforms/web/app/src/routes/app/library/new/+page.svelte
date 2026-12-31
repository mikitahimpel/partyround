<script lang="ts">
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { page } from "$app/state";
  import { getLocale } from "$lib/paraglide/runtime";
  import { offeredGame } from "$lib/modules/game-catalog";
  import { ClaudeOffer } from "$lib/modules/claude";
  import {
    AiGuide,
    gameLabel,
    NewPackChooser,
    PackInterviewScreen,
  } from "$lib/modules/library";
  import * as m from "$lib/paraglide/messages";

  const gameId = $derived(offeredGame(page.url.searchParams.get("game")));
  const language = getLocale() === "ru" ? "ru" : "en";
</script>

<svelte:head>
  <title>{m.library_new_head_title()}</title>
</svelte:head>

<!-- The conversation and its brief sit side by side in the page column. -->
<AppPage>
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
    <NewPackChooser />
    <ClaudeOffer />
  {/if}
</AppPage>
