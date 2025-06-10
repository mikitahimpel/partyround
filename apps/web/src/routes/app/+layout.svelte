<script lang="ts">
  import Header from "$lib/components/header.svelte";

  let { children } = $props();
</script>

<div class="grid h-svh grid-rows-[auto_1fr]">
  <Header />
  <main class="overflow-y-auto">
    {@render children()}
  </main>
</div>
