import { Layer, Option, Redacted } from "effect";
import { AuthConfig } from "../lib/runtime/config";

export { fakeAiGateway, fakeAiOperations } from "@partyround/server-ai-contract/testing";
export {
  fakeAuthService,
  fakeConnectedApps,
  fakeUserService,
} from "@partyround/server-auth/testing";
export {
  fakeAiQuota,
  fakeRoomGateway,
  fakeRoomService,
} from "@partyround/server-room-contract/testing";

export const DIAGNOSTIC_TOKEN = "diagnostic-token";

export const fakeAuthConfig = () =>
  Layer.succeed(AuthConfig, {
    secret: Option.none(),
    baseUrl: Option.none(),
    trustedOrigins: [],
    diagnosticToken: Option.some(Redacted.make(DIAGNOSTIC_TOKEN)),
    google: Option.none(),
  });
