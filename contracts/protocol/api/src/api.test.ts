import { describe, expect, it } from "@effect/vitest";
import { Context, Effect, Option, Schema } from "effect";
import { HttpApi } from "effect/http-api";
import { PartyRoundApi } from "./api";
import { CommaSeparatedIds } from "@partyround/protocol-auth";

const STRICT_ENDPOINTS = [
  "rooms.create",
  "rooms.update",
  "rooms.join",
  "displays.register",
  "displays.pair",
  "displays.revoke",
  "displays.startLink",
  "displays.signOut",
  "displays.chooseRoom",
  "displays.leaveRoom",
  "displays.steer",
  "displays.confirmLink",
  "displays.unlink",
  "ai.suggestRoles",
  "ai.generateQuiz",
  "ai.quizChat",
  "library.createPack",
  "library.generatePack",
  "library.interviewPack",
  "library.updatePack",
  "library.deletePack",
  "library.duplicatePack",
  "library.createNight",
  "library.updateNight",
  "library.deleteNight",
  "library.startNight",
  "library.loadPack",
  "library.nextGame",
  "library.previousGame",
  "library.startSession",
  "library.endSession",
  "library.queueGame",
  "library.reorderQueue",
  "library.removeQueued",
  "library.startNext",
  "images.upload",
  "images.generate",
  "images.remove",
  "connectedApps.revoke",
  "account.setPassword",
  "account.unlink",
  "account.sendVerification",
  "session.renewGuestToken",
];

const endpointsWithBodies = () => {
  const found: Array<{ readonly name: string; readonly strict: boolean }> = [];
  HttpApi.reflect(PartyRoundApi, {
    onGroup: () => {},
    onEndpoint: ({ group, endpoint, mergedAnnotations }) => {
      if (endpoint.method === "GET") return;
      const options = Context.getOption(mergedAnnotations, HttpApi.PayloadParseOptions);
      found.push({
        name: `${group.identifier}.${endpoint.identifier}`,
        strict: Option.exists(options, (value) => value.onExcessProperty === "error"),
      });
    },
  });
  return found;
};

describe("PartyRoundApi", () => {
  it("rejects unknown body fields on every endpoint with a body", () => {
    const endpoints = endpointsWithBodies();
    expect(endpoints.map((endpoint) => endpoint.name).sort()).toEqual([...STRICT_ENDPOINTS].sort());
    expect(endpoints.every((endpoint) => endpoint.strict)).toBe(true);
  });

  it.effect("decodes a comma-separated id list", () =>
    Effect.gen(function* () {
      const ids = yield* Schema.decodeUnknownEffect(CommaSeparatedIds)(" u1, ,u2 ");
      expect(ids).toEqual(["u1", "u2"]);
    }),
  );

  it.effect("encodes ids back into one query value", () =>
    Effect.gen(function* () {
      const encoded = yield* Schema.encodeEffect(CommaSeparatedIds)(["u1", "u2"]);
      expect(encoded).toBe("u1,u2");
    }),
  );
});
