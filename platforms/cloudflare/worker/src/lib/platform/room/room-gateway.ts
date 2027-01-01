import { Effect, Layer, Schema } from "effect";
import { WorkerEnv } from "../../runtime/worker-env";
import {
  Admission,
  RoomGateway,
  RoomGatewayError,
  RoomPackRefusedError,
  RoomStepMalformedError,
  RoomStepRefusedError,
  type EndSessionRequest,
  type RoomSetupRequest,
} from "@partyround/server-room-contract";
import { RejectionReason, type HostStep } from "@partyround/game-sdk";

const ROOM_ORIGIN = "https://room.internal";
const ROOM_FULL_CODE = "ROOM_FULL";
const GAME_NOT_WAITING_CODE = "GAME_NOT_WAITING";
const ADMISSION_ANSWER_STATUSES = new Set([200, 409]);
const NO_CONTENT = 204;
const BAD_REQUEST = 400;
const CONFLICT = 409;

const RefusalAnswer = Schema.Struct({ message: Schema.String });
const StepRefusalAnswer = Schema.Struct({ reason: RejectionReason, message: Schema.String });

const AdmissionAnswer = Schema.Struct({
  allowed: Schema.Boolean,
  code: Schema.optional(Schema.String),
});

const RoomPhase = Schema.Literals(["Lobby", "Starting", "Playing", "Finished"]);
const LineupAnswer = Schema.Struct({ activePlayers: Schema.Number, phase: RoomPhase });

type SetupAction = "load-pack" | "start" | "end";

export const toAdmission = (answer: typeof AdmissionAnswer.Type): Admission => {
  if (answer.allowed) return Admission.Admitted();
  if (answer.code === ROOM_FULL_CODE) return Admission.RoomFull();
  if (answer.code === GAME_NOT_WAITING_CODE) return Admission.GameInProgress();
  return Admission.Closed();
};

const admissionUrl = (code: string) =>
  new URL(`/ws/room/${encodeURIComponent(code)}/admission`, ROOM_ORIGIN);

const setupUrl = (action: SetupAction) => new URL(`/internal/room-setup/${action}`, ROOM_ORIGIN);

export const HOST_STEP_PATH = "/internal/host-step";
export const ANNOUNCE_PATH = "/internal/room-announce";

const hostStepUrl = () => new URL(HOST_STEP_PATH, ROOM_ORIGIN);

export const displayRevocationUrl = (displayId: string) =>
  new URL(`/internal/displays/${encodeURIComponent(displayId)}/revoke`, ROOM_ORIGIN);

const gatewayError = (message: string) => (cause: unknown) =>
  new RoomGatewayError({ message, cause });

const readJson = (response: Response) =>
  Effect.tryPromise({ try: () => response.json(), catch: gatewayError("Invalid room response") });

const decodeOrFail = <S extends Schema.Top & { readonly DecodingServices: never }>(
  schema: S,
  value: unknown,
) =>
  Schema.decodeUnknownEffect(schema)(value).pipe(
    Effect.mapError(gatewayError("Unexpected room response")),
  );

/** Reaches the room Durable Object through the `ROOM_DO` namespace. */
export const RoomGatewayLive = Layer.effect(
  RoomGateway,
  Effect.gen(function* () {
    const env = yield* WorkerEnv;

    const fetchRoom = (code: string, request: Request) =>
      Effect.tryPromise({
        try: () => env.ROOM_DO.get(env.ROOM_DO.idFromName(code)).fetch(request),
        catch: gatewayError("Room is unreachable"),
      });

    const admissionAnswer = Effect.fn("RoomGateway.admissionAnswer")(function* (code: string) {
      const response = yield* fetchRoom(code, new Request(admissionUrl(code)));
      if (!ADMISSION_ANSWER_STATUSES.has(response.status)) {
        return yield* new RoomGatewayError({
          message: `Room admission failed with ${response.status}`,
        });
      }
      return yield* readJson(response);
    });

    const admission = Effect.fn("RoomGateway.admission")(function* (code: string) {
      const answer = yield* decodeOrFail(AdmissionAnswer, yield* admissionAnswer(code));
      return toAdmission(answer);
    });

    // The admission answer already counts the table and names the game's phase.
    const lineup = Effect.fn("RoomGateway.lineup")(function* (code: string) {
      const answer = yield* decodeOrFail(LineupAnswer, yield* admissionAnswer(code));
      return { players: answer.activePlayers, phase: answer.phase };
    });

    const revokeDisplay = Effect.fn("RoomGateway.revokeDisplay")(function* (
      code: string,
      displayId: string,
    ) {
      const request = new Request(displayRevocationUrl(displayId), { method: "POST" });
      const response = yield* fetchRoom(code, request);
      if (response.status === NO_CONTENT) return;
      return yield* new RoomGatewayError({
        message: `Display revocation failed with ${response.status}`,
      });
    });

    const setUp = Effect.fn("RoomGateway.setUp")(function* (
      code: string,
      action: SetupAction,
      request: RoomSetupRequest | EndSessionRequest,
    ) {
      const body = JSON.stringify(request);
      const init = { method: "POST", body, headers: { "content-type": "application/json" } };
      const response = yield* fetchRoom(code, new Request(setupUrl(action), init));
      if (response.status === NO_CONTENT) return;
      if (response.status === CONFLICT) {
        const answer = yield* decodeOrFail(RefusalAnswer, yield* readJson(response));
        return yield* new RoomPackRefusedError({ message: answer.message });
      }
      return yield* new RoomGatewayError({
        message: `Room ${action} failed with ${response.status}`,
      });
    });

    const announceChange = Effect.fn("RoomGateway.announceChange")(function* (code: string) {
      const request = new Request(new URL(ANNOUNCE_PATH, ROOM_ORIGIN), { method: "POST" });
      const response = yield* fetchRoom(code, request);
      if (response.status === NO_CONTENT) return;
      return yield* new RoomGatewayError({
        message: `Room announcement failed with ${response.status}`,
      });
    });

    const steer = Effect.fn("RoomGateway.steer")(function* (
      code: string,
      hostId: string,
      step: HostStep<unknown>,
    ) {
      const body = JSON.stringify({ roomCode: code, hostId, step });
      const init = { method: "POST", body, headers: { "content-type": "application/json" } };
      const response = yield* fetchRoom(code, new Request(hostStepUrl(), init));
      if (response.status === NO_CONTENT) return;
      if (response.status === CONFLICT) {
        const answer = yield* decodeOrFail(StepRefusalAnswer, yield* readJson(response));
        return yield* new RoomStepRefusedError(answer);
      }
      if (response.status === BAD_REQUEST) {
        const answer = yield* decodeOrFail(RefusalAnswer, yield* readJson(response));
        return yield* new RoomStepMalformedError(answer);
      }
      return yield* new RoomGatewayError({
        message: `Room host step failed with ${response.status}`,
      });
    });

    return RoomGateway.of({
      admission,
      lineup,
      announceChange,
      revokeDisplay,
      loadPack: (code, request) => setUp(code, "load-pack", request),
      startSession: (code, request) => setUp(code, "start", request),
      // Ending a game refuses nothing: a refusal here is the room failing.
      endSession: (code, request) =>
        setUp(code, "end", request).pipe(
          Effect.catchTag("RoomPackRefusedError", (refused) =>
            Effect.fail(new RoomGatewayError({ message: refused.message })),
          ),
        ),
      steer,
    });
  }),
);
