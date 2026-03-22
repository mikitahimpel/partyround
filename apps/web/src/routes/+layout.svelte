<script lang="ts">
  import "../app.css";
  import { setApiClient, createApiClient } from "$lib/core";

  let { children } = $props();

  setApiClient(createApiClient("/api"));
</script>

{@render children()}
