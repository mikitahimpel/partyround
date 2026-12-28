import { Context, Data, Effect, Layer, Schema } from "effect";
import { WorkerEnv } from "../../runtime/worker-env";
import type { RoomSetupRequest } from "../game";
import { RoomGatewayError, RoomPackRefusedError } from "./room-errors";

const ROOM_ORIGIN = "https://room.internal";
const ROOM_FULL_CODE = "ROOM_FULL";
const ADMISSION_ANSWER_STATUSES = new Set([200, 409]);
const NO_CONTENT = 204;
const CONFLICT = 409;

const RefusalAnswer = Schema.Struct({ message: Schema.String });

const AdmissionAnswer = Schema.Struct({
  allowed: Schema.Boolean,
  code: Schema.optional(Schema.String),
});

export type Admission = Data.TaggedEnum<{
  Admitted: {};
  RoomFull: {};
  Closed: {};
}>;
export const Admission = Data.taggedEnum<Admission>();

export const toAdmission = (answer: typeof AdmissionAnswer.Type): Admission => {
  if (answer.allowed) return Admission.Admitted();
  if (answer.code === ROOM_FULL_CODE) return Admission.RoomFull();
  return Admission.Closed();
};

const admissionUrl = (code: string) =>
  new URL(`/ws/room/${encodeURIComponent(code)}/admission`, ROOM_ORIGIN);

const setupUrl = (action: "load-pack" | "switch") =>
  new URL(`/internal/room-setup/${action}`, ROOM_ORIGIN);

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

type RoomGatewayShape = {
  readonly admission: (code: string) => Effect.Effect<Admission, RoomGatewayError>;
  readonly revokeDisplay: (
    code: string,
    displayId: string,
  ) => Effect.Effect<void, RoomGatewayError>;
  readonly loadPack: (
    code: string,
    request: RoomSetupRequest,
  ) => Effect.Effect<void, RoomGatewayError | RoomPackRefusedError>;
  readonly switchGame: (
    code: string,
    request: RoomSetupRequest,
  ) => Effect.Effect<void, RoomGatewayError | RoomPackRefusedError>;
};

export class RoomGateway extends Context.Service<RoomGateway, RoomGatewayShape>()("RoomGateway") {
  static readonly layer = Layer.effect(
    RoomGateway,
    Effect.gen(function* () {
      const env = yield* WorkerEnv;

      const fetchRoom = (code: string, request: Request) =>
        Effect.tryPromise({
          try: () => env.ROOM_DO.get(env.ROOM_DO.idFromName(code)).fetch(request),
          catch: gatewayError("Room is unreachable"),
        });

      const admission = Effect.fn("RoomGateway.admission")(function* (code: string) {
        const response = yield* fetchRoom(code, new Request(admissionUrl(code)));
        if (!ADMISSION_ANSWER_STATUSES.has(response.status)) {
          return yield* new RoomGatewayError({
            message: `Room admission failed with ${response.status}`,
          });
        }
        const answer = yield* decodeOrFail(AdmissionAnswer, yield* readJson(response));
        return toAdmission(answer);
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
        action: "load-pack" | "switch",
        request: RoomSetupRequest,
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

      return RoomGateway.of({
        admission,
        revokeDisplay,
        loadPack: (code, request) => setUp(code, "load-pack", request),
        switchGame: (code, request) => setUp(code, "switch", request),
      });
    }),
  );
}
