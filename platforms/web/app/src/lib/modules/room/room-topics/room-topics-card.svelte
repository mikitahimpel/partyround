<script lang="ts">
  import Heart from "@lucide/svelte/icons/heart";
  import Lightbulb from "@lucide/svelte/icons/lightbulb";
  import { MAX_TOPICS_PER_PLAYER, TOPIC_MAX_LENGTH, type TopicSuggestion } from "@partyround/game-sdk";
  import { Button } from "@partyround/ui/button";
  import { Composer } from "@partyround/ui/composer";
  import { Row, RowList } from "@partyround/ui/row";
  import { Section } from "@partyround/ui/section";
  import * as m from "$lib/paraglide/messages";

  type Props = {
    /** The most liked first, as the room ranks them. */
    topics: ReadonlyArray<TopicSuggestion>;
    viewerId: string;
    onSuggest: (text: string) => void;
    onLike: (topicId: string) => void;
  };

  let { topics, viewerId, onSuggest, onLike }: Props = $props();

  let draft = $state("");

  const ownCount = $derived(topics.filter((topic) => topic.by === viewerId).length);
  const canSuggest = $derived(ownCount < MAX_TOPICS_PER_PLAYER);

  const likedByViewer = (topic: TopicSuggestion) => topic.likes.includes(viewerId);

  function suggest(text: string) {
    onSuggest(text.slice(0, TOPIC_MAX_LENGTH));
    draft = "";
  }
</script>

<!-- Topics for the host's next quiz: what players suggested, liked by the others, and a line to
     add one. The room sends the list back to everyone, so a suggestion shows once it's taken. -->
<Section title={m.room_topics_title()} description={m.room_topics_description()} level={3}>
  {#snippet media()}<Lightbulb aria-hidden="true" />{/snippet}
  {#if topics.length > 0}
    <RowList label={m.room_topics_title()} compact>
      {#each topics as topic (topic.id)}
        <Row title={topic.text}>
          {#snippet trailing()}
            <Button
              variant={likedByViewer(topic) ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={likedByViewer(topic)}
              aria-label={m.room_topics_like({ topic: topic.text })}
              onclick={() => onLike(topic.id)}
            >
              <Heart aria-hidden="true" fill={likedByViewer(topic) ? "currentColor" : "none"} />
              {topic.likes.length}
            </Button>
          {/snippet}
        </Row>
      {/each}
    </RowList>
  {/if}
  {#if canSuggest}
    <Composer
      bind:value={draft}
      placeholder={m.room_topics_placeholder()}
      sendLabel={m.room_topics_send()}
      onSend={suggest}
    />
  {:else}
    <p class="room-topics__note">{m.room_topics_enough()}</p>
  {/if}
</Section>

<style>
  .room-topics__note {
    color: var(--muted-foreground);
    font-size: var(--text-small);
  }
</style>
