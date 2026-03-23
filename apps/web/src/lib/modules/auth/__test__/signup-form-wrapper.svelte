<script lang="ts">
  import { setSessionStore, setApiClient } from "$lib/core";
  import type { SessionStore, ApiClient } from "$lib/core";
  import SignupForm from "../signup-form.svelte";

  interface Props {
    sessionStore: SessionStore;
    apiClient: ApiClient;
  }

  let { sessionStore, apiClient }: Props = $props();

  setSessionStore(sessionStore);
  setApiClient(apiClient);
</script>

<SignupForm />
