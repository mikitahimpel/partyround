import { NodeRuntime } from "@effect/platform-node";
import { Console, Effect } from "effect";
import { Board } from "@partyround/game-board";
import { WhoAmI } from "@partyround/game-who-am-i";
import { localWorker } from "@partyround/cloudflare/local-worker";
import { apiAs, createPack, loadPack, openRoom, signUpHost } from "./front-desk";
import { BOARD_PACK } from "./games/board";
import { playtestLayer, gather, startGame } from "./table";

/**
 * A stage for looking at the web app with real data: the Worker in workerd, a host account, a
 * pack, a game night, a Who Am I lobby with three guests seated and a Board game in its first
 * phase, every guest kept connected. It prints one JSON line (`Stage`) and runs until stopped,
 * so a browser can sign in as the host and walk the app's own pages (platforms/web/visual-audit).
 */
export interface Stage {
  readonly apiOrigin: string;
  readonly host: { readonly email: string; readonly password: string };
  readonly packId: string;
  readonly nightId: string;
  readonly lobbyCode: string;
  readonly gameCode: string;
}

const HOST = { email: "stage-host@example.test", password: "stage-host-password-1" };
const GUESTS = ["Ari", "Bo", "Cy"];

const setTheStage = (apiOrigin: string) =>
  Effect.gen(function* () {
    const host = yield* signUpHost("Hana", HOST);
    const pack = yield* createPack(host, BOARD_PACK);
    const api = yield* apiAs(host.token);
    const night = yield* api.library.createNight({
      payload: {
        title: "Friday night",
        rounds: [{ gameId: "board", packId: pack.id, settings: {} }],
      },
    });
    const lobby = yield* openRoom(host, {
      name: "Friday night",
      mode: "who-am-i",
      settings: { maxPlayers: 8 },
    });
    yield* gather(WhoAmI, host, lobby, GUESTS);
    const game = yield* openRoom(host, {
      name: "Board night",
      mode: "board",
      settings: { maxPlayers: 6 },
    });
    yield* loadPack(host, game.code, pack.id);
    yield* startGame(yield* gather(Board, host, game, GUESTS));
    const stage: Stage = {
      apiOrigin,
      host: HOST,
      packId: pack.id,
      nightId: night.id,
      lobbyCode: lobby.code,
      gameCode: game.code,
    };
    yield* Console.log(JSON.stringify(stage));
    return yield* Effect.never;
  }).pipe(Effect.provide(playtestLayer({ apiUrl: apiOrigin, webOrigin: apiOrigin })));

const program = Effect.gen(function* () {
  const worker = yield* localWorker;
  return yield* setTheStage(worker.origin);
}).pipe(Effect.scoped);

NodeRuntime.runMain(program);
