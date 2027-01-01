import { Result, Schema } from "effect";
import { PlayerId } from "../seat";

// A topic is a few words for the next quiz, not a question: it fits one line of a chip.
export const TOPIC_MAX_LENGTH = 60;
// Enough for an evening's worth of quizzes; more would bury the ones people liked.
export const MAX_TOPICS = 24;
// One guest can't fill the list on their own.
export const MAX_TOPICS_PER_PLAYER = 3;

export const TopicText = Schema.String.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(TOPIC_MAX_LENGTH),
);

/** A topic a player suggested for the next quiz, with who liked it. */
export const TopicSuggestion = Schema.Struct({
  id: Schema.String,
  text: Schema.String,
  by: PlayerId,
  likes: Schema.Array(PlayerId),
});
export type TopicSuggestion = typeof TopicSuggestion.Type;

/** What a player asks of the room itself, beside the game on the table. */
export const RoomAction = Schema.TaggedUnion({
  SuggestTopic: { text: TopicText },
  // Likes a topic, or takes the like back.
  LikeTopic: { topicId: Schema.String },
  // The host lets players suggest topics, or stops them.
  OpenTopics: { open: Schema.Boolean },
});
export type RoomAction = typeof RoomAction.Type;

/** A room action as it travels from a client of protocol 2. */
export const RoomActionMessage = Schema.TaggedStruct("RoomAction", { action: RoomAction });
export type RoomActionMessage = typeof RoomActionMessage.Type;

/** The room's topics and whether players may suggest them. */
export interface RoomTopics {
  readonly open: boolean;
  readonly topics: ReadonlyArray<TopicSuggestion>;
}

export interface TopicActor {
  readonly playerId: string;
  readonly isHost: boolean;
}

const sameText = (left: string, right: string) =>
  left.trim().toLocaleLowerCase() === right.trim().toLocaleLowerCase();

const suggest = (
  topics: RoomTopics,
  actor: TopicActor,
  text: string,
  newId: string,
): Result.Result<RoomTopics, string> => {
  const trimmed = text.trim();
  if (!topics.open) return Result.fail("Topic suggestions are closed");
  if (trimmed.length === 0) return Result.fail("A topic needs a few words");
  if (topics.topics.some((topic) => sameText(topic.text, trimmed))) {
    return Result.fail("That topic is already on the list");
  }
  const own = topics.topics.filter((topic) => topic.by === actor.playerId);
  if (own.length >= MAX_TOPICS_PER_PLAYER) return Result.fail("You suggested enough topics");
  if (topics.topics.length >= MAX_TOPICS) return Result.fail("The list of topics is full");
  const topic = { id: newId, text: trimmed, by: actor.playerId, likes: [] };
  return Result.succeed({ ...topics, topics: [...topics.topics, topic] });
};

const toggleLike = (topic: TopicSuggestion, playerId: string): TopicSuggestion => {
  const liked = topic.likes.includes(playerId);
  const likes = liked ? topic.likes.filter((id) => id !== playerId) : [...topic.likes, playerId];
  return { ...topic, likes };
};

const like = (
  topics: RoomTopics,
  actor: TopicActor,
  topicId: string,
): Result.Result<RoomTopics, string> => {
  if (!topics.topics.some((topic) => topic.id === topicId)) return Result.fail("No such topic");
  const liked = topics.topics.map((topic) =>
    topic.id === topicId ? toggleLike(topic, actor.playerId) : topic,
  );
  return Result.succeed({ ...topics, topics: liked });
};

const openTopics = (
  topics: RoomTopics,
  actor: TopicActor,
  open: boolean,
): Result.Result<RoomTopics, string> =>
  actor.isHost ? Result.succeed({ ...topics, open }) : Result.fail("Only the host can do that");

/** The room's topics after `actor` took `action`, or why the room refused it. */
export const applyTopicAction = (
  topics: RoomTopics,
  actor: TopicActor,
  action: RoomAction,
  newId: string,
): Result.Result<RoomTopics, string> => {
  switch (action._tag) {
    case "SuggestTopic":
      return suggest(topics, actor, action.text, newId);
    case "LikeTopic":
      return like(topics, actor, action.topicId);
    case "OpenTopics":
      return openTopics(topics, actor, action.open);
  }
};

/** The most liked topics first; among equals, the earlier suggestion first. */
export const rankTopics = (
  topics: ReadonlyArray<TopicSuggestion>,
): ReadonlyArray<TopicSuggestion> =>
  topics
    .map((topic, index) => ({ topic, index }))
    .sort(
      (left, right) =>
        right.topic.likes.length - left.topic.likes.length || left.index - right.index,
    )
    .map(({ topic }) => topic);
