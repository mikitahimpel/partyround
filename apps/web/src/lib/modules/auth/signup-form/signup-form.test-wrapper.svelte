<script lang="ts">
  import { setSessionStore, setApiClient } from "$lib/core";
  import type { SessionStore, ApiClient } from "$lib/core";
  import SignupForm from "./signup-form.svelte";

  export let sessionStore: SessionStore = undefined as unknown as SessionStore;
  export let apiClient: ApiClient = undefined as unknown as ApiClient;
  export let redirectTo: string | null = null;

  setSessionStore(sessionStore);
  setApiClient(apiClient);
</script>

<SignupForm {redirectTo} />
