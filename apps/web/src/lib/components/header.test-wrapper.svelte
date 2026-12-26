<script lang="ts">
  import { setApiClient, setSessionStore, type ApiClient, type SessionStore } from "$lib/core";
  import Header from "./header.svelte";

  const apiClient: ApiClient = {
    call: () => Promise.reject(new Error("not used")),
    postAuth: async () => undefined,
  };

  const sessionStore: SessionStore = {
    getToken: () => null,
    setToken: () => undefined,
    getUserId: () => "host-1",
    setUserId: () => undefined,
    clear: () => undefined,
    getLocale: () => "en",
    setLocale: async () => undefined,
  };

  setApiClient(apiClient);
  setSessionStore(sessionStore);
</script>

<Header />
