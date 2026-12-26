<script lang="ts">
  import { DisplayScreen, DisplayShell, startDisplay } from "$lib/modules/display";
  import * as m from "$lib/paraglide/messages";

  // Seeded before anything reads the pairing, so a reload resumes the same display.
  startDisplay();
  const origin = window.location.origin;
</script>

<svelte:head>
  <title>{m.display_head_title()}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<DisplayShell>
  <DisplayScreen {origin} />
</DisplayShell>
