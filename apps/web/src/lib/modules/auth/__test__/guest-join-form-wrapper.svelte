<script lang="ts">
  import { setSessionStore } from "$lib/core";
  import type { SessionStore } from "$lib/core";
  import GuestJoinForm from "../guest-join-form.svelte";

  interface Props {
    roomCode: string;
    sessionStore: SessionStore;
  }

  let { roomCode, sessionStore }: Props = $props();

  setSessionStore(sessionStore);
</script>

<GuestJoinForm {roomCode} />
