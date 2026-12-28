<script lang="ts">
  import { playerColor, seatName, stageColors, type Seats } from "@partyround/display-model";
  import type { SignalView } from "@partyround/game-signal";
  import type { ImageRef } from "@partyround/schema";
  import { awardLine, guesserTokens, lockedLabel } from "@partyround/game-signal-display";
  import FacePill from "../../kit/face-pill.svelte";
  import { itemIn } from "../../kit/motion";
  import PlayerTokens from "../../kit/player-tokens.svelte";
  import PropMoment from "../../kit/prop-moment.svelte";
  import StagePicture from "../../kit/stage-picture.svelte";
  import StageText from "../../kit/stage-text.svelte";
  import TimerPuck from "../../kit/timer-puck.svelte";
  import SignalWords from "./signal-words.svelte";

  const PUCK_SIZE = 200;
  const TOKEN_ROW_WIDTH = 1300;
  const AWARD_HEIGHT = 84;
  const AWARD_STAGGER_MS = 80;
  // The signal's picture stands where the timer stood while clues were coming in.
  const TARGET_PICTURE = { width: 320, height: 240 };
  const PICTURE_RADIUS = 28;

  type Props = { view: SignalView; seats: Seats; now: number };
  let { view, seats, now }: Props = $props();
</script>

{#snippet heading(
  title: string,
  detail: string,
  endsAt: number | undefined,
  picture: ImageRef | undefined = undefined,
)}
  <div class="heading">
    <div class="heading-copy">
      <StageText role="headline" lines={2}>{title}</StageText>
      <StageText role="lead" color={stageColors.textMuted}>{detail}</StageText>
    </div>
    {#if endsAt !== undefined}
      <TimerPuck {endsAt} {now} size={PUCK_SIZE} />
    {/if}
    {#if picture !== undefined}
      <StagePicture image={picture} size={TARGET_PICTURE} radius={PICTURE_RADIUS} />
    {/if}
  </div>
{/snippet}

{#snippet guessers(tokens: ReturnType<typeof guesserTokens>, note: string)}
  <div class="footer">
    <PlayerTokens entries={tokens} rowWidth={TOKEN_ROW_WIDTH} />
    <StageText role="body" color={stageColors.textMuted}>{note}</StageText>
  </div>
{/snippet}

{#if view._tag === "Choosing"}
  <PropMoment
    prop="landing-how-run-round"
    title="Deck: {view.deck.title}"
    detail="The host is dealing the first words."
  />
{:else if view._tag === "Sending"}
  {const sender = $derived(seatName(seats, view.round.senderId))}
  <div class="stage">
    {@render heading(
      `${sender} is picking clues`,
      "One of these words is the signal. Only the sender knows which.",
      view.deadline,
    )}
    <SignalWords clues={[]} words={view.round.candidates} />
    {@render guessers(guesserTokens(view, seats), `Waiting for ${sender}'s first clue`)}
  </div>
{:else if view._tag === "Revealing"}
  {const tokens = $derived(guesserTokens(view, seats))}
  <div class="stage">
    {@render heading("Which word is the signal?", "Lock in early for more points.", view.nextClueAt)}
    <SignalWords clues={view.clues} words={view.round.candidates} />
    {@render guessers(tokens, lockedLabel(tokens))}
  </div>
{:else if view._tag === "RoundOver"}
  {const target = $derived(view.round.candidates[view.targetIndex] ?? "")}
  {const scored = $derived(view.awards.filter((award) => award.points > 0))}
  <div class="stage">
    {@render heading(
      `The signal was “${target}”`,
      "Points for every quick guess.",
      undefined,
      view.targetImage,
    )}
    <SignalWords clues={view.clues} words={view.round.candidates} targetIndex={view.targetIndex} />
    {#if scored.length === 0}
      <div class="awards">
        <StageText role="lead" color={stageColors.textMuted}>{awardLine(view, seats)}</StageText>
      </div>
    {:else}
      <div class="awards">
        {#each scored as award, index (award.playerId)}
          <div in:itemIn={index * AWARD_STAGGER_MS}>
            <FacePill
              edge={playerColor(seats, award.playerId)}
              radius={AWARD_HEIGHT / 2}
              style="display: flex; align-items: center; gap: 14px; height: {AWARD_HEIGHT}px;
                padding: 0 30px"
            >
              <StageText role="chip" color={stageColors.ink}>
                {seatName(seats, award.playerId)}
              </StageText>
              <StageText role="chip" color={stageColors.gold} style="font-weight: 900">
                +{award.points}
              </StageText>
            </FacePill>
          </div>
        {/each}
      </div>
    {/if}
  </div>
{:else}
  <PropMoment
    prop="quiz-podium-stage-cutout"
    title="That’s the game"
    detail="{view.deck.title}: final scores coming up."
  />
{/if}

<style>
  .stage {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 24px;
    height: 100%;
  }

  .heading {
    display: flex;
    align-items: center;
    gap: 40px;
  }

  .heading-copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .footer {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    margin-top: auto;
  }

  .awards {
    display: flex;
    gap: 18px;
    margin-top: auto;
  }
</style>
