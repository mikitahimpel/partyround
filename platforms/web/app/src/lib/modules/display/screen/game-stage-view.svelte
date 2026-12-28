<script lang="ts">
  import type { Seats } from "@partyround/display-model";
  import { picturesAheadOf, stageScreenOf, type GameStage } from "@partyround/client-display";
  import { preloadImages } from "$lib/modules/game/core";
  import { usePictureUrls } from "../kit/pictures";
  import PropMoment from "../kit/prop-moment.svelte";
  import PlayScreen from "./play-screen.svelte";
  import ResultsScreen from "./results-screen.svelte";
  import { getLocale } from "$lib/paraglide/runtime";
  import ShowcaseScreen from "./showcase-screen.svelte";

  type Props = { stage: GameStage; seats: Seats; now: number; timerEndsAt: number | null };
  let { stage, seats, now, timerEndsAt }: Props = $props();

  const screen = $derived(stageScreenOf(stage, { seats, timerEndsAt, locale: getLocale() }));
  const urlOf = usePictureUrls();

  $effect(() => {
    const urls = picturesAheadOf(stage).map((image) => urlOf(image.imageId));
    preloadImages(urls.filter((url) => url !== undefined));
  });
</script>

<!-- Every game draws through the screen primitives; nothing here knows one game from another. -->
{#if screen._tag === "Moment"}
  <PropMoment prop={screen.prop} title={screen.title} detail={screen.detail} />
{:else if screen._tag === "Play"}
  <PlayScreen {screen} {seats} {now} />
{:else if screen._tag === "Showcase"}
  <ShowcaseScreen {screen} {seats} />
{:else}
  <ResultsScreen {screen} {seats} />
{/if}
