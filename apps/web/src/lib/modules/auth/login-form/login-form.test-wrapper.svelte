<script lang="ts">
  import { setSessionStore, setApiClient } from "$lib/core";
  import type { SessionStore, ApiClient } from "$lib/core";
  import LoginForm from "./login-form.svelte";

  export let sessionStore: SessionStore = undefined as unknown as SessionStore;
  export let apiClient: ApiClient = undefined as unknown as ApiClient;
  export let redirectTo: string | null = null;

  setSessionStore(sessionStore);
  setApiClient(apiClient);
</script>

<LoginForm {redirectTo} />
