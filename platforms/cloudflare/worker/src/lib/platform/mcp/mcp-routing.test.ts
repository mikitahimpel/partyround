import { describe, expect, it } from "vitest";
import { Option } from "effect";
import { unverifiedSubject } from "./mcp-routing";

const jwt = (payload: unknown) =>
  ["header", Buffer.from(JSON.stringify(payload)).toString("base64url"), "signature"].join(".");

const withAuthorization = (value: string) =>
  new Request("https://partyround.test/mcp", { headers: { authorization: value } });

describe("unverifiedSubject", () => {
  it("reads the subject of a bearer JWT", () => {
    const subject = unverifiedSubject(withAuthorization(`Bearer ${jwt({ sub: "user-1" })}`));
    expect(subject).toEqual(Option.some("user-1"));
  });

  it("has none for a missing, opaque or subject-less token", () => {
    expect(unverifiedSubject(new Request("https://partyround.test/mcp"))).toEqual(Option.none());
    expect(unverifiedSubject(withAuthorization("Bearer opaque-token"))).toEqual(Option.none());
    expect(unverifiedSubject(withAuthorization(`Bearer ${jwt({ azp: "x" })}`))).toEqual(
      Option.none(),
    );
  });
});
