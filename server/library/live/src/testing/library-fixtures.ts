import { builtInDeck } from "@partyround/game-signal";
import type { GameNight, Pack } from "@partyround/protocol-library";
import { owner } from "@partyround/server-room-contract/testing";

const AT = 1_000;

export const rolesPack: Pack = {
  id: "pack-roles",
  ownerId: owner.id,
  gameId: "who-am-i",
  title: "Heroes",
  language: "en",
  source: "manual",
  content: { roles: [{ name: "Batman" }, { name: "Robin" }, { name: "Alfred" }] },
  createdAt: AT,
  updatedAt: AT,
};

export const quizPack: Pack = {
  id: "pack-quiz",
  ownerId: owner.id,
  gameId: "quiz",
  title: "Pub quiz",
  language: "en",
  source: "manual",
  content: {
    questions: [
      {
        id: "q1",
        question: "Capital of France?",
        controlType: "text-input",
        options: [],
        correctAnswers: ["Paris"],
        difficulty: "easy",
      },
    ],
  },
  createdAt: AT,
  updatedAt: AT,
};

export const deckPack: Pack = {
  id: "pack-deck",
  ownerId: owner.id,
  gameId: "signal",
  title: "Kitchen deck",
  language: "en",
  source: "mcp",
  content: { deck: { ...builtInDeck("en"), id: "kitchen", title: "Kitchen deck" } },
  createdAt: AT,
  updatedAt: AT,
};

export const fridayNight: GameNight = {
  id: "night-1",
  ownerId: owner.id,
  title: "Friday",
  rounds: [
    { gameId: "quiz", packId: quizPack.id },
    { gameId: "signal", packId: deckPack.id, settings: { cycles: 2 } },
    { gameId: "who-am-i", packId: rolesPack.id },
  ],
  createdAt: AT,
  updatedAt: AT,
};
