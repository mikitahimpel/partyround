<script lang="ts">
  import { DisplayScreen, startDisplay } from "$lib/modules/display";
  import * as m from "$lib/paraglide/messages";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // Seeded before anything reads the pairing, so a reload resumes the same display.
  startDisplay();
  const origin = window.location.origin;
</script>

<svelte:head>
  <title>{m.display_head_title()}</title>
  <meta name="robots" content="noindex" />
  <meta name="theme-color" content="#0f0d0b" />
</svelte:head>

<!-- A TV is watched in a dim room: the display keeps its dark stage whatever the site uses. -->
<div data-theme="dark">
  <DisplayScreen {origin} mode={data.mode} beat={data.beat} demoUrl={data.demoUrl} liveUrl={data.liveUrl} />
</div>
