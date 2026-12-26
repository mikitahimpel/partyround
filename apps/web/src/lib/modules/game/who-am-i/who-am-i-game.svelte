<script lang="ts">
  import { Eye } from "@lucide/svelte";
  import type { WhoAmIAction, WhoAmIModel } from "@partyround/game-who-am-i";
  import type { Player } from "@partyround/schema";
  import {
    RoleCard,
    GamePhase,
    GameCommandRow,
    PlayerListGrid,
    PresenceRail,
    FinishedPhase,
  } from "$lib/modules/game/core";
  import { Button } from "@partyround/ui/button";
  import CreateRoleForm from "./create-role-view/create-role-view.svelte";
  import GuessRoleForm from "./guess-role-view/guess-role-view.svelte";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    status: "planning" | "playing" | "round-ended" | "finished";
    model: WhoAmIModel;
    players: ReadonlyArray<Player>;
    userId: string;
    isAdmin: boolean;
    isSending: boolean;
    onAction: (action: WhoAmIAction) => void;
  };

  let { status, model, players, userId, isAdmin, isSending, onAction }: Props = $props();

  const sortedRoles = $derived(model.roles);
  const playerNames = $derived(
    new Map(players.map((player) => [player.userId, player.displayName] as const)),
  );
  const guessedCount = $derived(sortedRoles.filter((role) => role.isGuessed).length);
  const currentMystery = $derived(
    model.turnRole ?? sortedRoles.find((role) => !role.isGuessed) ?? sortedRoles[0],
  );

  const currentMysteryName = $derived(
    currentMystery
      ? (currentMystery.isGuessed
          ? (currentMystery.name ?? m.game_whoami_mystery_revealed())
          : m.game_whoami_mystery_who())
      : m.game_whoami_mystery_waiting(),
  );

  const roundNumber = $derived(model.round);

  // Live presence — submitted-roles during create-role, answered during playing.
  // For who-am-i, a role is "submitted" when *anyone* has named it (role.name is set).
  // For playing, the "active" indicator is true for the player whose mystery is being guessed.
  const railItems = $derived(
    players.map((player) => {
      const role = sortedRoles.find((r) => r.createdTo === player.userId);
      let state: boolean = false;
      if (status === "planning") {
        state = role !== undefined && role.name !== null && role.name.length > 0;
      } else if (status === "playing") {
        state = role !== undefined && role.isGuessed;
      } else if (status === "round-ended") {
        state = role !== undefined && role.isGuessed;
      }
      return {
        id: player.userId,
        displayName: player.displayName,
        isCurrent: player.userId === userId,
        isAdmin: player.isAdmin,
        state,
      };
    }),
  );

  const railMode = $derived<"submitted-roles" | "revealed">(
    status === "planning" ? "submitted-roles" : "revealed",
  );

  const phaseEyebrow = $derived(
    status === "planning"
      ? m.game_whoami_planning_kicker()
      : status === "playing"
        ? m.game_whoami_playing_kicker()
        : m.game_whoami_ended_kicker(),
  );

  const phaseTitle = $derived(
    status === "planning"
      ? m.game_whoami_planning_title()
      : status === "playing"
        ? m.game_whoami_playing_title()
        : m.game_whoami_ended_title(),
  );

  const phaseCopy = $derived(
    status === "planning"
      ? m.game_whoami_planning_copy()
      : status === "playing"
        ? m.game_whoami_playing_copy()
        : m.game_whoami_ended_copy(),
  );

  function pad(n: number) {
    return n.toString().padStart(2, "0");
  }
</script>

{#key status}
  {#if status === "planning" || status === "playing" || status === "round-ended"}
    <GamePhase {status} class="who-phase phase-stage who-phase--{status}">
      <!-- Viewport-spanning dark band wraps the band + hero + rail so the
           broadcast surface anchors on the page's centered container rather
           than the off-center left column. -->
      <section class="who-stage-bleed who-stage-bleed--{status}">
        <div class="who-stage-bleed__inner who-grid">
          <div class="who-grid__main">
            <section class="stage-band who-band" aria-label={m.game_whoami_planning_stats_aria()}>
              <span class="who-band__eyebrow">
                <i class="who-band__dot"></i>
                {phaseEyebrow}
              </span>
              <span class="who-band__round">
                <span class="who-band__round-label">ROUND</span>
                <strong>{pad(roundNumber)}</strong>
                <span class="who-band__round-sep">//</span>
                <span class="who-band__round-state">
                  {#if status === "planning"}{m.game_whoami_planning_stat_phase_value()}
                  {:else if status === "playing"}{m.game_whoami_playing_round_status_live()}
                  {:else}{m.game_whoami_ended_reveal_label()}{/if}
                </span>
              </span>
            </section>

            <section class="stage-hero who-hero" aria-label={m.game_whoami_spotlight_aria()}>
              <div class="who-hero__copy">
                <h2 class="stage-display who-hero__title">{phaseTitle}</h2>
                <p class="who-hero__copy-text">{phaseCopy}</p>
              </div>

              {#if status === "playing"}
                <aside class="who-hero__spotlight" aria-live="polite">
                  <span class="who-hero__spotlight-eyebrow">{m.game_whoami_spotlight_label()}</span>
                  <strong class="who-hero__spotlight-name">{currentMysteryName}</strong>
                  <span class="who-hero__spotlight-meta">
                    {#if currentMystery}
                      {m.game_whoami_spotlight_seat_copy({ seat: currentMystery.position + 1 })}
                    {:else}
                      {m.game_whoami_spotlight_waiting_copy()}
                    {/if}
                  </span>
                </aside>
              {:else if status === "planning"}
                <aside class="who-hero__tally" aria-live="polite">
                  <span class="who-hero__tally-eyebrow">{m.game_whoami_planning_stat_cards_label()}</span>
                  <strong class="who-hero__tally-number">
                    {pad(sortedRoles.filter((r) => r.name).length)}<span>/</span>{pad(sortedRoles.length || players.length)}
                  </strong>
                </aside>
              {:else}
                <aside class="who-hero__tally who-hero__tally--reveal" aria-live="polite">
                  <span class="who-hero__tally-eyebrow">{m.game_whoami_ended_stat_revealed_label()}</span>
                  <strong class="who-hero__tally-number">
                    {pad(guessedCount)}<span>/</span>{pad(sortedRoles.length)}
                  </strong>
                  <span class="who-hero__tally-meta">{m.game_whoami_ended_reveal_title()}</span>
                </aside>
              {/if}
            </section>
          </div>

          <aside class="who-grid__rail stage-rail">
            <PresenceRail mode={railMode} layout="rail" items={railItems} />
          </aside>
        </div>
      </section>

      <div class="who-grid who-grid--body">
        <div class="who-grid__main">
          {#if status === "planning"}
            <div class="stage-rail-strip">
              <PresenceRail mode={railMode} layout="strip" items={railItems} />
            </div>
            <CreateRoleForm submitted={model.hasWritten} {isSending} onWrite={(name) => onAction({ _tag: "WriteRole", name })} />

          {:else if status === "playing"}
            <div class="stage-rail-strip">
              <PresenceRail mode={railMode} layout="strip" items={railItems} />
            </div>
            {#if model.isMyTurn}
              <GuessRoleForm {isSending} onGuess={(guess) => onAction({ _tag: "Guess", guess })} />
            {/if}
            <PlayerListGrid class="who-card-table">
              {#each sortedRoles as role}
                <RoleCard
                  {role}
                  isCurrentUser={role.createdTo === userId}
                  seatName={playerNames.get(role.createdTo)}
                />
              {/each}
            </PlayerListGrid>

          {:else if status === "round-ended"}
            <div class="stage-rail-strip">
              <PresenceRail mode={railMode} layout="strip" items={railItems} />
            </div>
            <PlayerListGrid class="who-card-table">
              {#each sortedRoles as role}
                <RoleCard
                  {role}
                  isCurrentUser={role.createdTo === userId}
                  seatName={playerNames.get(role.createdTo)}
                />
              {/each}
            </PlayerListGrid>
            {#if isAdmin}
              <GameCommandRow>
                <Button
                  onclick={() => onAction({ _tag: "NextRound" })}
                  class="who-next-round-button"
                  size="lg"
                >
                  <Eye />
                  {m.game_next_round_button()}
                </Button>
              </GameCommandRow>
            {/if}
          {/if}
        </div>
      </div>
    </GamePhase>

  {:else if status === "finished"}
    <GamePhase {status} class="who-phase phase-stage">
      <FinishedPhase>
        {#snippet body()}
          <section class="who-cast" aria-label={m.game_whoami_finished_cast_title()}>
            <header class="who-cast__head">
              <span class="who-cast__eyebrow">
                <i></i>
                {m.game_whoami_finished_cast_eyebrow()}
              </span>
              <h2 class="who-cast__title">{m.game_whoami_finished_cast_title()}</h2>
              <p class="who-cast__copy">{m.game_whoami_finished_cast_copy()}</p>
            </header>
            <PlayerListGrid class="who-card-table">
              {#each sortedRoles as role}
                <RoleCard
                  {role}
                  isCurrentUser={role.createdTo === userId}
                  seatName={playerNames.get(role.createdTo)}
                />
              {/each}
            </PlayerListGrid>
          </section>
        {/snippet}
      </FinishedPhase>
    </GamePhase>
  {/if}
{/key}

<style>
  :global(.who-phase) {
    gap: 0;
  }

  :global(.who-next-round-button) {
    width: 100%;
  }

  /* 2-col grid at xl, single col below. The rail sits next to the main column. */
  .who-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.4rem;
    min-width: 0;
  }

  @media (min-width: 1280px) {
    .who-grid {
      grid-template-columns: minmax(0, 1fr) 22rem;
      gap: 1.5rem;
      align-items: start;
    }
  }

  @media (min-width: 1536px) {
    .who-grid {
      grid-template-columns: minmax(0, 56rem) 24rem;
    }
  }

  /* Body grid (form/cards below hero) inherits the same 2-col rhythm so
     content aligns vertically with the hero's column above. The rail
     column is empty — rail content lives inside the bleed band. */

  .who-grid__main {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .who-grid__main {
      gap: 1.5rem;
    }
  }

  .who-grid__rail {
    display: none;
    min-width: 0;
  }

  @media (min-width: 1280px) {
    .who-grid__rail {
      display: block;
    }
  }

  /* Sub-stagger choreography — per direction §4.4. Band 0ms, hero 80ms, display 180ms, rail 260ms. */
  :global(.who-phase .stage-band),
  :global(.who-phase .stage-hero),
  :global(.who-phase .stage-display),
  :global(.who-phase .stage-rail) {
    opacity: 0;
    animation: who-stage-rise 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  :global(.who-phase .stage-band) {
    animation-delay: 0ms;
    transform: translateY(-8px);
  }

  :global(.who-phase .stage-hero) {
    animation-delay: 80ms;
    transform: translateY(0) scale(0.985);
  }

  :global(.who-phase .stage-display) {
    animation-delay: 180ms;
    transform: translateY(20px);
  }

  :global(.who-phase .stage-rail),
  :global(.who-phase .stage-rail-strip) {
    animation-delay: 260ms;
    opacity: 0;
    animation: who-stage-rise 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    animation-delay: 260ms;
    transform: translateY(12px);
  }

  @keyframes who-stage-rise {
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.who-phase .stage-band),
    :global(.who-phase .stage-hero),
    :global(.who-phase .stage-display),
    :global(.who-phase .stage-rail),
    :global(.who-phase .stage-rail-strip) {
      animation: none;
      opacity: 1;
      transform: none;
    }
  }

  /* The phase-index status row: ROUND 02 // PLAYING */
  .who-band {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.55rem 0.95rem;
    color: rgba(255, 255, 255, 0.74);
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 999px;
    backdrop-filter: blur(18px);
  }

  .who-band__eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    color: #fff;
    font-size: 0.7rem;
    font-weight: 780;
    text-transform: uppercase;
    letter-spacing: 0;
  }

  .who-band__dot {
    width: 0.42rem;
    height: 0.42rem;
    background: #ffd95c;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 217, 92, 0.22);
  }

  :global(.who-phase--planning .who-band__dot) {
    background: #23b7d2;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.22);
  }

  :global(.who-phase--round-ended .who-band__dot) {
    background: #ff6a3d;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.22);
  }

  .who-band__round {
    display: inline-flex;
    align-items: baseline;
    gap: 0.4rem;
    color: rgba(255, 255, 255, 0.72);
    font-size: 0.78rem;
    font-weight: 580;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-variant-numeric: tabular-nums;
  }

  /* Two weights only: muted scaffolding ("ROUND" + "//") at 580 and a single
     bright cluster ("01 LIVE") at 780. The indicator reads as one tight value. */
  .who-band__round-label,
  .who-band__round-sep {
    color: rgba(255, 255, 255, 0.48);
    font-weight: 580;
  }

  .who-band__round strong,
  .who-band__round-state {
    color: #fff;
    font-weight: 780;
  }

  /* Viewport-spanning dark band — anchored on the page's centered container
     (.room-page) so the band's center IS the viewport's center. At lg+ the
     band carries the dark gradient + radials; at mobile, the band collapses
     to a card-on-cream (background suppressed) so the hero is the moment
     without the broadcast bleed. */
  .who-stage-bleed {
    position: relative;
    color: #fff;
  }

  @media (min-width: 1024px) {
    .who-stage-bleed {
      width: 100vw;
      margin-left: calc(50% - 50vw);
      background:
        radial-gradient(circle at 86% 18%, rgba(255, 217, 92, 0.22), transparent 26rem),
        radial-gradient(circle at 14% 88%, rgba(35, 183, 210, 0.16), transparent 28rem),
        linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%);
      border-block: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
    }
  }

  :global(.who-phase--planning .who-stage-bleed) {
    background:
      radial-gradient(circle at 84% 22%, rgba(35, 183, 210, 0.22), transparent 28rem),
      radial-gradient(circle at 18% 84%, rgba(255, 106, 61, 0.12), transparent 28rem),
      linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%);
  }

  :global(.who-phase--round-ended .who-stage-bleed) {
    background:
      radial-gradient(circle at 86% 18%, rgba(255, 106, 61, 0.2), transparent 28rem),
      radial-gradient(circle at 14% 86%, rgba(255, 217, 92, 0.14), transparent 28rem),
      linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%);
  }

  /* Inner container restores the page's centered max-width and re-uses
     the 2-col grid for hero (left) + rail (right) — so content stays
     in the original column while the gradient fills the viewport. */
  .who-stage-bleed__inner {
    width: 100%;
  }

  @media (min-width: 1024px) {
    .who-stage-bleed__inner {
      max-width: 78rem;
      margin-inline: auto;
      padding: 1.5rem clamp(1.5rem, 5vw, 3rem) 2rem;
    }
  }

  @media (min-width: 1536px) {
    .who-stage-bleed__inner {
      max-width: 86rem;
    }
  }

  /* Hero now sits inside the bleed band — no surface of its own at lg+.
     At mobile the hero retains its self-contained dark card recipe since
     the bleed wrapper is transparent there. */
  .who-hero {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.4rem;
    padding: 1.4rem 1.3rem;
    color: #fff;
    background:
      radial-gradient(circle at 86% 18%, rgba(255, 217, 92, 0.22), transparent 13rem),
      radial-gradient(circle at 14% 88%, rgba(35, 183, 210, 0.16), transparent 14rem),
      linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%);
    border: 1px solid rgba(255, 255, 255, 0.13);
    border-radius: var(--radius);
    box-shadow: 0 24px 70px rgba(16, 16, 20, 0.22);
  }

  :global(.who-phase--planning .who-hero) {
    background:
      radial-gradient(circle at 84% 22%, rgba(35, 183, 210, 0.22), transparent 14rem),
      radial-gradient(circle at 18% 84%, rgba(255, 106, 61, 0.12), transparent 14rem),
      linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%);
  }

  :global(.who-phase--round-ended .who-hero) {
    background:
      radial-gradient(circle at 86% 18%, rgba(255, 106, 61, 0.2), transparent 14rem),
      radial-gradient(circle at 14% 86%, rgba(255, 217, 92, 0.14), transparent 14rem),
      linear-gradient(145deg, #19191d 0%, #101014 58%, #07080a 100%);
  }

  /* lg+: the bleed wrapper owns the dark surface, so the hero strips its
     own card chrome (background/border/shadow/radius) and just lays out
     its content over the band. */
  @media (min-width: 1024px) {
    .who-hero {
      grid-template-columns: 1.5fr 1fr;
      gap: 2rem;
      padding: 1rem 0 0;
      min-height: 18rem;
      align-items: center;
      background: transparent;
      border: none;
      box-shadow: none;
      border-radius: 0;
    }

    :global(.who-phase--planning .who-hero),
    :global(.who-phase--round-ended .who-hero) {
      background: transparent;
    }
  }

  .who-hero__copy {
    display: flex;
    flex-direction: column;
    gap: 0.95rem;
    min-width: 0;
  }

  .who-hero__title {
    margin: 0;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.2rem, 5.6vw, 3.8rem);
    font-weight: 680;
    line-height: 0.94;
    letter-spacing: 0;
    overflow-wrap: anywhere;
  }

  @media (min-width: 1024px) {
    .who-hero__title {
      font-size: clamp(2.8rem, 5.2vw, 4.5rem);
    }
  }

  .who-hero__copy-text {
    margin: 0;
    max-width: 32ch;
    color: rgba(255, 255, 255, 0.66);
    font-size: 0.96rem;
    line-height: 1.55;
  }

  @media (min-width: 1024px) {
    .who-hero__copy-text {
      font-size: 1rem;
      max-width: 36ch;
    }
  }

  /* The spotlight box on the right 40% — owns the mystery name. Quieter container so the name dominates. */
  .who-hero__spotlight {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    padding: 1.05rem 1.15rem;
    color: #fff;
    background:
      linear-gradient(180deg, rgba(255, 217, 92, 0.085), rgba(255, 255, 255, 0.02)),
      rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 217, 92, 0.34);
    border-radius: var(--radius);
    /* The spotlight sits inside the hero — its drop must read lighter than the hero's,
       not heavier. Matches the landing inline-card recipe scaled for the dark surface. */
    box-shadow:
      0 18px 44px rgba(0, 0, 0, 0.22),
      inset 0 1px 0 rgba(255, 255, 255, 0.13);
    backdrop-filter: blur(18px);
    min-width: 0;
  }

  .who-hero__spotlight::after {
    position: absolute;
    inset: -1px;
    pointer-events: none;
    content: "";
    background: radial-gradient(circle at 100% 0%, rgba(255, 217, 92, 0.2), transparent 60%);
    border-radius: inherit;
  }

  .who-hero__spotlight-eyebrow {
    position: relative;
    z-index: 1;
    color: rgba(255, 217, 92, 0.85);
    font-size: 0.7rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .who-hero__spotlight-name {
    position: relative;
    z-index: 1;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.6rem, 8vw, 4.4rem);
    font-weight: 680;
    line-height: 0.88;
    letter-spacing: 0;
    overflow-wrap: anywhere;
  }

  @media (min-width: 1024px) {
    .who-hero__spotlight-name {
      font-size: clamp(3rem, 5vw, 4.5rem);
    }

    /* Optical nudge: pull the spotlight toward the hero's top-right corner radial
       so the yellow halo reads as the spotlight's atmosphere, not as a collision. */
    .who-hero__spotlight {
      margin-top: -0.2rem;
      margin-right: -0.4rem;
    }
  }

  .who-hero__spotlight-meta {
    position: relative;
    z-index: 1;
    color: rgba(255, 255, 255, 0.62);
    font-size: 0.84rem;
    line-height: 1.4;
  }

  /* Tally — replaces the nested dark-card-in-dark-card counter. Inline typography
     in the hero's right column: eyebrow → ClashDisplay number → meta. No container,
     no border, no background. The hero itself is the surface. */
  .who-hero__tally {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
    padding: 0;
    color: #fff;
    background: transparent;
    border: none;
    border-radius: 0;
    box-shadow: none;
    backdrop-filter: none;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .who-hero__tally {
      align-items: flex-end;
      text-align: right;
    }
  }

  .who-hero__tally-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.42rem;
    color: rgba(255, 255, 255, 0.55);
    font-size: 0.7rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* Yellow accent dot prefixed to the eyebrow on revealed, cyan on planning —
     small semantic anchor without painting the whole label. */
  .who-hero__tally-eyebrow::before {
    content: "";
    width: 0.42rem;
    height: 0.42rem;
    background: #23b7d2;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(35, 183, 210, 0.22);
  }

  .who-hero__tally--reveal .who-hero__tally-eyebrow::before {
    background: #ff6a3d;
    box-shadow: 0 0 0 4px rgba(255, 106, 61, 0.22);
  }

  .who-hero__tally-number {
    display: inline-flex;
    align-items: baseline;
    gap: 0.05em;
    color: #fff;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(2.8rem, 6vw, 4rem);
    font-weight: 680;
    line-height: 0.92;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
  }

  .who-hero__tally-number span {
    color: rgba(255, 255, 255, 0.32);
    font-weight: 460;
  }

  .who-hero__tally-meta {
    color: rgba(255, 255, 255, 0.5);
    font-size: 0.78rem;
    font-weight: 580;
    line-height: 1.3;
    letter-spacing: 0;
  }

  /* Inline rail strip — only visible at lg (no rail column). */
  .stage-rail-strip {
    display: none;
  }

  @media (min-width: 1024px) and (max-width: 1279px) {
    .stage-rail-strip {
      display: block;
    }
  }

  /* Card grid breathing — light radial under the cards keeps them from floating in a void. */
  :global(.who-card-table) {
    position: relative;
  }

  :global(.who-card-table::before) {
    position: absolute;
    inset: -0.75rem;
    z-index: -1;
    pointer-events: none;
    content: "";
    background: radial-gradient(ellipse at center, rgba(16, 16, 20, 0.045), transparent 70%);
  }

  /* The closing "Everyone's roles" section — §4.6 calls for a tabular review band
     between the winner hero and the CTA. The role-card grid below carries the data;
     the head provides the editorial framing (eyebrow → display, 1:5 ratio). */
  .who-cast {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .who-cast {
      gap: 1.4rem;
    }
  }

  .who-cast__head {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-inline: 0.1rem;
  }

  .who-cast__eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    width: fit-content;
    color: rgba(16, 16, 20, 0.6);
    font-family:
      Inter,
      ui-sans-serif,
      system-ui,
      -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      sans-serif;
    font-size: 0.7rem;
    font-weight: 780;
    line-height: 1;
    letter-spacing: 0;
    text-transform: uppercase;
  }

  .who-cast__eyebrow i {
    width: 0.42rem;
    height: 0.42rem;
    background: #ff9a4b;
    border-radius: 999px;
    box-shadow: 0 0 0 4px rgba(255, 154, 75, 0.18);
  }

  /* Panel-title ramp per §4.2 — eyebrow → display at roughly 1:5. */
  .who-cast__title {
    margin: 0;
    color: #101014;
    font-family: "ClashDisplay-Variable", sans-serif;
    font-size: clamp(1.85rem, 3.4vw, 2.4rem);
    font-weight: 600;
    line-height: 1.02;
    letter-spacing: 0;
  }

  @media (min-width: 1024px) {
    .who-cast__title {
      font-size: clamp(2.2rem, 3.6vw, 2.8rem);
    }
  }

  .who-cast__copy {
    margin: 0;
    max-width: 48ch;
    color: rgba(16, 16, 20, 0.58);
    font-size: 0.95rem;
    line-height: 1.55;
  }

  @media (max-width: 640px) {
    .who-hero {
      padding: 1.1rem;
      min-height: auto;
    }

    .who-hero__title {
      font-size: clamp(1.85rem, 8vw, 2.5rem);
    }

    .who-hero__spotlight-name {
      font-size: clamp(2rem, 11vw, 3.1rem);
    }

    .who-band {
      padding: 0.42rem 0.7rem;
      gap: 0.55rem;
    }

    .who-band__round {
      font-size: 0.72rem;
    }
  }
</style>
