<script lang="ts">
  import { PublicSection } from "$lib/components/layout";
  import { boardName } from "$lib/modules/game/board/name";
  import * as m from "$lib/paraglide/messages";
  import ModeCard from "./cards/mode-card.svelte";
  import SectionHeading from "./section-heading.svelte";
</script>

<PublicSection class="modes-section" label={m.landing_home_modes_kicker()}>
  <SectionHeading kicker={m.landing_home_modes_kicker()} />
  <div class="modes-section__grid">
    <ModeCard
      mark="who-am-i"
      href="/who-am-i-game-online"
      title={m.landing_home_modes_whoami_title()}
      body={m.landing_home_modes_whoami_body()}
      players={m.landing_home_modes_whoami_players()}
      duration={m.landing_home_modes_whoami_duration()}
      pill={m.landing_home_modes_pill_live()}
      image="/images/props/who-am-i-stage-cutout.png"
      webpImage="/images/props/who-am-i-stage-cutout.webp"
    />
    <ModeCard
      mark="quiz"
      href="/quiz-game-with-friends"
      title={m.landing_home_modes_quiz_title()}
      body={m.landing_home_modes_quiz_body()}
      players={m.landing_home_modes_quiz_players()}
      duration={m.landing_home_modes_quiz_duration()}
      pill={m.landing_home_modes_pill_live()}
      image="/images/props/quiz-podium-stage-cutout.png"
      webpImage="/images/props/quiz-podium-stage-cutout.webp"
    />
    <ModeCard
      mark="board"
      href="/category-quiz-game"
      title={boardName()}
      body={m.landing_home_modes_board_body()}
      players={m.landing_home_modes_board_players()}
      duration={m.landing_home_modes_board_duration()}
      pill={m.landing_home_modes_pill_live()}
      image="/images/props/board-card.svg"
    />
    <ModeCard
      mark="signal"
      href="/signal-word-game"
      title={m.landing_home_modes_signal_title()}
      body={m.landing_home_modes_signal_body()}
      players={m.landing_home_modes_signal_players()}
      duration={m.landing_home_modes_signal_duration()}
      pill={m.landing_home_modes_pill_live()}
      image="/images/props/signal-stage-cutout.png"
      webpImage="/images/props/signal-stage-cutout.webp"
    />
  </div>
</PublicSection>

<style>
  :global(.modes-section) {
    display: grid;
    gap: var(--space-6);
    margin-bottom: var(--space-24);
  }

  .modes-section__grid {
    display: grid;
    gap: var(--space-4);
  }

  @media (min-width: 768px) {
    .modes-section__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (min-width: 1024px) {
    .modes-section__grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
