<script lang="ts">
  import type { Pack } from "@partyround/protocol-library";
  import type { Room } from "@partyround/schema";
  import { onMount } from "svelte";
  import { AppPage, AppPageHeader } from "$lib/components/layout";
  import { FIXTURE_PACK_LIST } from "$lib/modules/dev-preview";
  import { NextGameDialog } from "$lib/modules/library";

  // A lobby's Next game sheet with the library answered here, not by the API: each game's list
  // arrives after a delay long enough to see the sheet hold still while it loads.
  const LOAD_DELAY_MS = 700;
  const DAY_MS = 86_400_000;

  const room: Room = {
    id: "dev-room",
    code: "FRI42K",
    name: "Friday night",
    mode: "quiz",
    status: "open",
    maxPlayers: 8,
    createdBy: "host",
    coverImageUrl: null,
    settings: { maxPlayers: 8 },
  };

  // The longest real names, one word longer than a line, and two packs of one name.
  const quiz = FIXTURE_PACK_LIST.find((pack) => pack.gameId === "quiz");
  const extraPacks: ReadonlyArray<Pack> = quiz
    ? [
        { ...quiz, id: "dev-twin-1", title: "Обо всём понемногу" },
        { ...quiz, id: "dev-twin-2", title: "Обо всём понемногу", updatedAt: quiz.updatedAt - DAY_MS },
        { ...quiz, id: "dev-long", title: "Экзистенциальные вопросы о Смешариках и Америке" },
      ]
    : [];
  const packs = [...FIXTURE_PACK_LIST, ...extraPacks];

  const answerOf = (url: URL) => {
    const gameId = url.searchParams.get("gameId");
    const list = packs.filter((pack) => gameId === null || pack.gameId === gameId);
    return new Response(JSON.stringify(list), { headers: { "content-type": "application/json" } });
  };

  // The page's fetch answers the library itself; the sheet loads nothing before it opens.
  onMount(() => {
    const realFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input), location.href);
      if (!url.pathname.endsWith("/packs")) return realFetch(input, init);
      await new Promise((resolve) => setTimeout(resolve, LOAD_DELAY_MS));
      return answerOf(url);
    };
    return () => {
      window.fetch = realFetch;
    };
  });
</script>

<AppPage>
  <AppPageHeader title="Next game sheet" />
  <NextGameDialog {room} />
</AppPage>
