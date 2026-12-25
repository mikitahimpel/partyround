import type {
  Game,
  Player,
  PublicQuizAnswer,
  PublicQuizQuestion,
  QuizTeam,
  Role,
} from "@partyround/schema";
import {
  createSnapshotCollection,
  createSnapshotItem,
  type RoomRowsSource,
} from "./create-snapshot-collection";

export { type RoomRowsSource } from "./create-snapshot-collection";

const roleKey = (role: Role) => `${role.createdBy}-${role.createdTo}-${role.round}`;
const answerKey = (answer: PublicQuizAnswer) => `${answer.questionId}:${answer.userId}`;

export const createGameStateCollection = (source: RoomRowsSource) =>
  createSnapshotItem<Game>({
    id: "game-state",
    getKey: () => "current",
    select: (rows) => [rows.game],
    source,
  });

export const createPlayersCollection = (source: RoomRowsSource) =>
  createSnapshotCollection<Player>({
    id: "players",
    getKey: (player) => player.userId,
    select: (rows) => rows.players,
    source,
  });

export const createRolesCollection = (source: RoomRowsSource) =>
  createSnapshotCollection<Role>({
    id: "roles",
    getKey: roleKey,
    select: (rows) => rows.roles,
    source,
  });

export const createQuestionsCollection = (source: RoomRowsSource) =>
  createSnapshotCollection<PublicQuizQuestion>({
    id: "questions",
    getKey: (question) => question.id,
    select: (rows) => rows.questions,
    source,
  });

export const createAnswersCollection = (source: RoomRowsSource) =>
  createSnapshotCollection<PublicQuizAnswer>({
    id: "answers",
    getKey: answerKey,
    select: (rows) => rows.answers,
    source,
  });

export const createTeamsCollection = (source: RoomRowsSource) =>
  createSnapshotCollection<QuizTeam>({
    id: "teams",
    getKey: (team) => team.id,
    select: (rows) => rows.teams,
    source,
  });
