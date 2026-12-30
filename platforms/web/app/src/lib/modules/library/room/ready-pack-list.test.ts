import { describe, expect, test } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/svelte";
import RegistryScope from "$lib/core/registry-scope.test-wrapper.svelte";
import { makeTestRegistry, type RecordedRequest } from "$lib/core/test-registry.test-support";
import ReadyPackList from "./ready-pack-list.svelte";

const FIXTURE_TIME = Date.UTC(2026, 11, 1);

const quizPack = (id: string, title: string, source: string) => ({
  id,
  ownerId: source === "built-in" ? "built-in" : "u1",
  source,
  createdAt: FIXTURE_TIME,
  updatedAt: FIXTURE_TIME,
  title,
  language: "en",
  gameId: "quiz",
  content: {
    questions: [
      {
        id: "q1",
        question: "Which planet has the most moons?",
        controlType: "single-select",
        options: [
          { id: "a", label: "Saturn" },
          { id: "b", label: "Jupiter" },
        ],
        correctAnswers: ["a"],
        difficulty: "easy",
        explanation: "Saturn passed Jupiter in 2023.",
      },
    ],
  },
});

const PACKS = [
  quizPack("built-in-quiz-en", "Warm-up quiz", "built-in"),
  quizPack("office", "Office trivia", "manual"),
];

const respond = (request: RecordedRequest) =>
  request.method === "GET" && request.url.includes("/packs")
    ? Response.json(PACKS)
    : Response.json({});

const renderList = () => {
  const { registry, requests } = makeTestRegistry(respond);
  render(RegistryScope, {
    props: {
      registry,
      component: ReadyPackList,
      innerProps: { roomCode: "ABC123", gameId: "quiz" },
    },
  });
  return requests;
};

describe("ReadyPackList", () => {
  test("lists the host's own packs before the built-in ones", async () => {
    renderList();

    await screen.findByText("Office trivia");
    const titles = screen.getAllByRole("listitem").map((row) => row.textContent ?? "");
    expect(titles[0]).toContain("Office trivia");
    expect(titles[1]).toContain("Warm-up quiz");
    expect(titles[1]).toContain("Built-in");
  });

  test("looking inside shows the questions with the answers hidden", async () => {
    renderList();

    const row = (await screen.findByText("Warm-up quiz")).closest("li");
    await fireEvent.click(within(row as HTMLElement).getByRole("button", { name: "Look inside" }));

    expect(await screen.findByText("Which planet has the most moons?")).toBeTruthy();
    expect(screen.queryByText("Saturn passed Jupiter in 2023.")).toBeNull();
  });

  test("playing a pack loads it into the room", async () => {
    const requests = renderList();

    const row = (await screen.findByText("Office trivia")).closest("li");
    await fireEvent.click(within(row as HTMLElement).getByRole("button", { name: "Play" }));

    await expect
      .poll(() => requests.find((request) => request.url.endsWith("/rooms/ABC123/pack"))?.body)
      .toMatchObject({ packId: "office" });
  });
});
