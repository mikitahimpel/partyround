<script lang="ts">
  import { displaySessions, type DisplayKey } from "@partyround/client-session";
  import type { Room } from "@partyround/schema";
  import * as m from "$lib/paraglide/messages";
  import { quizBoard, signalBoard, whoAmIBoard } from "./board";
  import GameDisplay from "./game-display.svelte";
  import QuizStage from "./stage/quiz-stage.svelte";
  import SignalStage from "./stage/signal-stage.svelte";
  import WhoAmIStage from "./stage/who-am-i-stage.svelte";

  type Props = { room: Room; displayKey: DisplayKey; origin: string };
  let { room, displayKey, origin }: Props = $props();

  const whoAmI = displaySessions["who-am-i"];
  const quiz = displaySessions.quiz;
  const signal = displaySessions.signal;
</script>

{#if room.mode === "who-am-i"}
  <GameDisplay
    {room}
    {origin}
    modeLabel={m.room_layout_mode_whoami()}
    screenAtom={whoAmI.screen(displayKey)}
    connectionAtom={whoAmI.connection(displayKey)}
    boardOf={whoAmIBoard}
  >
    {#snippet stage(view, seats)}
      <WhoAmIStage {view} {seats} />
    {/snippet}
  </GameDisplay>
{:else if room.mode === "quiz"}
  <GameDisplay
    {room}
    {origin}
    modeLabel={m.room_layout_mode_quiz()}
    screenAtom={quiz.screen(displayKey)}
    connectionAtom={quiz.connection(displayKey)}
    boardOf={quizBoard}
  >
    {#snippet stage(view, seats)}
      <QuizStage {view} {seats} />
    {/snippet}
  </GameDisplay>
{:else}
  <GameDisplay
    {room}
    {origin}
    modeLabel={m.room_layout_mode_signal()}
    screenAtom={signal.screen(displayKey)}
    connectionAtom={signal.connection(displayKey)}
    boardOf={signalBoard}
  >
    {#snippet stage(view, seats)}
      <SignalStage {view} {seats} />
    {/snippet}
  </GameDisplay>
{/if}
