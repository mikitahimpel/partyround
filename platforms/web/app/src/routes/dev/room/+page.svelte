<script lang="ts">
  import { PREVIEW_SCREENS } from "$lib/modules/dev-preview";
</script>

<svelte:head>
  <title>Room previews</title>
</svelte:head>

<main class="preview-index">
  <h1>Room previews</h1>
  <ul>
    {#each PREVIEW_SCREENS as screen (screen.id)}
      <li><a href="/dev/room/{screen.id}">{screen.title}</a></li>
    {/each}
  </ul>
</main>

<style>
  .preview-index {
    width: min(100%, 40rem);
    margin-inline: auto;
    padding: var(--space-10) var(--space-4);
    font-size: var(--text-body);
  }

  .preview-index h1 {
    font-size: var(--text-title-2);
    font-weight: var(--text-title-2--font-weight);
    letter-spacing: var(--text-title-2--letter-spacing);
  }

  .preview-index ul {
    display: grid;
    gap: var(--space-1);
    padding: 0;
    list-style: none;
  }

  .preview-index a {
    display: block;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--control-radius);
  }

  .preview-index a:hover {
    background: var(--color-fill);
  }
</style>
