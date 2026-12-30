<script lang="ts">
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";
</script>

<!-- A request and what comes back, laid out as a chat: one surface, the request on the right,
     the reply on the left with the saved pack attached to it. -->
<figure class="claude-scene" aria-label={m.claude_hero_title()}>
  <div class="claude-scene__bubble is-you">
    <span class="claude-scene__author">{m.claude_scene_you()}:</span>
    <p>{m.claude_scene_request()}</p>
  </div>
  <div class="claude-scene__bubble is-claude">
    <span class="claude-scene__author">{m.claude_scene_claude()}:</span>
    <p>{m.claude_scene_reply()}</p>
    <div class="claude-scene__attachment">
      <Mark name="quiz" size="var(--space-8)" />
      <div class="claude-scene__attachment-text">
        <strong>{m.claude_scene_pack()}</strong>
        <span>{m.claude_scene_pack_meta()}</span>
      </div>
    </div>
  </div>
</figure>

<style>
  /* The one surface of the scene; the bubbles are fills on it, never cards of their own. */
  .claude-scene {
    /* A bubble is a row on the scene's card; its padding is never under its radius. */
    --bubble-padding: var(--space-5);
    --bubble-radius: var(--card-nested-radius);
    /* The attachment's corner follows the bubble's, a step tighter. */
    --attachment-radius: calc(var(--bubble-radius) - var(--space-2));
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: var(--card-padding);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  /* Both sides keep one width limit, so their inner edges sit the same distance from the
     frame's opposite edge. */
  .claude-scene__bubble {
    position: relative;
    display: grid;
    gap: var(--space-3);
    max-width: 85%;
    padding: var(--bubble-padding);
    border-radius: var(--bubble-radius);
  }

  /* The sides already say who speaks; the names stay for screen readers only. */
  .claude-scene__author {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .claude-scene__bubble p {
    margin: 0;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
    text-wrap: pretty;
  }

  .is-you {
    justify-self: end;
    color: var(--color-face-ink);
    background: var(--color-face);
  }

  .is-claude {
    justify-self: start;
    background: var(--color-fill);
  }

  /* The pack rides in the reply as an attachment row, as wide as the reply's text. */
  .claude-scene__attachment {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-3);
    background: var(--color-fill);
    border-radius: var(--attachment-radius);
  }

  .claude-scene__attachment-text {
    display: grid;
    min-width: 0;
  }

  .claude-scene__attachment strong {
    font-size: var(--text-body);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-body--line-height);
  }

  .claude-scene__attachment span {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }
</style>
