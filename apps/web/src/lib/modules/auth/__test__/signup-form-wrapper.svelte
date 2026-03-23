<script lang="ts">
  import { setSessionStore, setApiClient } from "$lib/core";
  import type { SessionStore, ApiClient } from "$lib/core";
  import SignupForm from "../signup-form.svelte";

  type Props = {
    sessionStore: SessionStore;
    apiClient: ApiClient;
  };
  const props: Props = $props();

  setSessionStore(props.sessionStore);
  setApiClient(props.apiClient);
</script>

<SignupForm />
