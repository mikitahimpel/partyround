import { Result } from "effect";
import { describe, expect, it } from "vitest";
import {
  applyTopicAction,
  MAX_TOPICS_PER_PLAYER,
  rankTopics,
  type RoomAction,
  type RoomTopics,
  type TopicActor,
} from "./room-topics";

const host: TopicActor = { playerId: "ana", isHost: true };
const guest: TopicActor = { playerId: "ben", isHost: false };
const open: RoomTopics = { open: true, topics: [] };

const take = (topics: RoomTopics, actor: TopicActor, action: RoomAction, id = "t1") =>
  applyTopicAction(topics, actor, action, id);

const suggest = (text: string): RoomAction => ({ _tag: "SuggestTopic", text });

describe("topics players suggest", () => {
  it("lets only the host open them", () => {
    const closed: RoomTopics = { open: false, topics: [] };
    const action: RoomAction = { _tag: "OpenTopics", open: true };
    expect(Result.isFailure(take(closed, guest, action))).toBe(true);
    expect(Result.getOrThrow(take(closed, host, action)).open).toBe(true);
  });

  it("takes a suggestion only while they are open, once per topic", () => {
    const closed: RoomTopics = { open: false, topics: [] };
    expect(Result.isFailure(take(closed, guest, suggest("Space")))).toBe(true);
    const once = Result.getOrThrow(take(open, guest, suggest("  Space ")));
    expect(once.topics).toEqual([{ id: "t1", text: "Space", by: "ben", likes: [] }]);
    expect(Result.isFailure(take(once, host, suggest("space"), "t2"))).toBe(true);
  });

  it("keeps one player from filling the list", () => {
    let topics = open;
    for (let index = 0; index < MAX_TOPICS_PER_PLAYER; index++) {
      topics = Result.getOrThrow(take(topics, guest, suggest(`Topic ${index}`), `t${index}`));
    }
    expect(Result.isFailure(take(topics, guest, suggest("One more"), "tx"))).toBe(true);
  });

  it("toggles a like and ranks the most liked first", () => {
    const one = Result.getOrThrow(take(open, guest, suggest("Space")));
    const both = Result.getOrThrow(take(one, host, suggest("Cats"), "t2"));
    const liked = Result.getOrThrow(take(both, host, { _tag: "LikeTopic", topicId: "t2" }));
    expect(rankTopics(liked.topics).map((topic) => topic.text)).toEqual(["Cats", "Space"]);
    const unliked = Result.getOrThrow(take(liked, host, { _tag: "LikeTopic", topicId: "t2" }));
    expect(rankTopics(unliked.topics).map((topic) => topic.text)).toEqual(["Space", "Cats"]);
  });
});
