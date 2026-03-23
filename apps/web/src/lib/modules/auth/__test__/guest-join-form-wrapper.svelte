<script lang="ts">
  import { setSessionStore, setApiClient } from "$lib/core";
  import type { SessionStore, ApiClient } from "$lib/core";
  import GuestJoinForm from "../guest-join-form.svelte";

  type Props = {
    roomCode: string;
    sessionStore: SessionStore;
    apiClient: ApiClient;
  };
  const props: Props = $props();

  setSessionStore(props.sessionStore);
  setApiClient(props.apiClient);
</script>

<GuestJoinForm roomCode={props.roomCode} />
