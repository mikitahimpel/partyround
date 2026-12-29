<script lang="ts">
  import { PublicPanel } from "$lib/components/layout";
  import { Mark } from "$lib/components/mark";
  import * as m from "$lib/paraglide/messages";
</script>

<!-- A request and what comes back, drawn with the app's own pack card rather than a picture. -->
<PublicPanel class="claude-scene">
  <figure class="claude-scene__chat" aria-label={m.claude_hero_title()}>
    <div class="claude-scene__message is-you">
      <span class="claude-scene__author">{m.claude_scene_you()}</span>
      <p>{m.claude_scene_request()}</p>
    </div>
    <div class="claude-scene__message">
      <span class="claude-scene__author">{m.claude_scene_claude()}</span>
      <p>{m.claude_scene_reply()}</p>
      <div class="claude-scene__pack">
        <Mark name="quiz" size="2.25rem" />
        <div>
          <strong>{m.claude_scene_pack()}</strong>
          <span>{m.claude_scene_pack_meta()}</span>
        </div>
      </div>
    </div>
  </figure>
</PublicPanel>

<style>
  :global(.claude-scene) {
    padding: var(--space-5);
  }

  .claude-scene__chat {
    display: grid;
    gap: var(--space-4);
    margin: 0;
  }

  .claude-scene__message {
    display: grid;
    gap: var(--space-2);
    max-width: 30rem;
    padding: var(--space-4);
    background: var(--color-surface);
    border-radius: var(--card-radius);
    box-shadow: var(--card-elevation);
  }

  .claude-scene__message.is-you {
    justify-self: end;
    background: var(--color-fill);
    box-shadow: none;
  }

  .claude-scene__message p {
    margin: 0;
    font-size: var(--text-body);
    line-height: var(--text-body--line-height);
  }

  .claude-scene__author {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
    font-weight: var(--font-weight-semibold);
  }

  .claude-scene__pack {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-3);
    background: var(--color-surface-raised);
    border-radius: var(--card-nested-radius);
    box-shadow: var(--card-elevation);
  }

  .claude-scene__pack div {
    display: grid;
  }

  .claude-scene__pack span {
    color: var(--color-foreground-muted);
    font-size: var(--text-caption);
  }
</style>
