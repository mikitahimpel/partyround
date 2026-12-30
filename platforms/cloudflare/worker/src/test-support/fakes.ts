import { Layer, Option, Redacted } from "effect";
import { AuthConfig } from "../lib/runtime/config";

export { fakeAiGateway, fakeAiOperations } from "@partyround/server-ai-contract/testing";
export {
  fakeAccountService,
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
// Signs guest tokens in endpoint tests; long enough for the guest token rules.
export const GUEST_TOKEN_SECRET = "test-guest-token-secret";

export const fakeAuthConfig = () =>
  Layer.succeed(AuthConfig, {
    secret: Option.some(Redacted.make(GUEST_TOKEN_SECRET)),
    baseUrl: Option.none(),
    trustedOrigins: [],
    diagnosticToken: Option.some(Redacted.make(DIAGNOSTIC_TOKEN)),
    google: Option.none(),
  });
