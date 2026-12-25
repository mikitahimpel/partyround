import type { Room, RoomSettings } from "@partyround/schema";
import type { RoomState, SessionUser } from "@partyround/protocol";

export const owner: SessionUser = {
  id: "owner-1",
  name: "Owner",
  email: "owner@example.com",
  isGuest: false,
};

export const otherUser: SessionUser = {
  id: "user-2",
  name: "Other",
  email: "other@example.com",
  isGuest: false,
};

export const guestUser: SessionUser = {
  id: "guest-9",
  name: "Guest",
  email: null,
  isGuest: true,
};

export const sessionUsers = [owner, otherUser, guestUser];

const settings: RoomSettings = { maxPlayers: 4 };

export const lobbyRoom: Room = {
  id: "room-1",
  code: "ABC123",
  name: "Lobby",
  mode: "quiz",
  status: "created",
  maxPlayers: 4,
  createdBy: owner.id,
  coverImageUrl: null,
  settings,
};

export const emptyRoomState: RoomState = {
  game: null,
  players: [],
  roles: [],
  questions: [],
  answers: [],
  teams: [],
};

export const sampleQuestion = {
  id: "q1",
  question: "What is the capital of France?",
  controlType: "single-select" as const,
  options: [
    { id: "a", label: "Paris" },
    { id: "b", label: "London" },
  ],
  correctAnswers: ["a"],
  difficulty: "easy" as const,
  points: 10,
};
