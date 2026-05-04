<script lang="ts">
  import { setSessionStore, setApiClient } from "$lib/core";
  import type { SessionStore, ApiClient } from "$lib/core";
  import GuestJoinForm from "./guest-join-form.svelte";

  export let roomCode = "";
  export let sessionStore: SessionStore = undefined as unknown as SessionStore;
  export let apiClient: ApiClient = undefined as unknown as ApiClient;

  setSessionStore(sessionStore);
  setApiClient(apiClient);
</script>

<GuestJoinForm {roomCode} />
