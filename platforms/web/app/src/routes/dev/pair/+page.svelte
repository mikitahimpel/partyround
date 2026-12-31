<script lang="ts">
  import { page } from "$app/state";
  import { PairCodeEntry } from "$lib/modules/display/host";
</script>

<!-- /dev/pair previews /app/pair opened without the screen's code; ?code=XX a broken one. -->
<svelte:head>
  <title>Pair preview</title>
</svelte:head>

<PairCodeEntry given={page.url.searchParams.get("code") ?? ""} />
