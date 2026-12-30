import { Result, Schema } from "effect";
import { PackRole, WhoAmIPackContent } from "@partyround/game-who-am-i";
import { foldText, type PlanGame } from "./plan-game";

const DEFAULT_ROLES = 24;
const MIN_ROLES = 12;
// The game takes 120; past 60 the answer takes long to write and the host to read.
const MAX_ROLES = 60;
const THEME_MAX_LENGTH = 80;

const RoleSpec = Schema.Struct({ name: Schema.String, hint: Schema.optional(Schema.String) });
type RoleSpec = typeof RoleSpec.Type;

const RolesPlanSpec = Schema.Struct({ theme: Schema.String, roles: Schema.Array(RoleSpec) });
type RolesPlanSpec = typeof RolesPlanSpec.Type;

const decodeRole = Schema.decodeUnknownResult(PackRole);

const pictureOf = (name: string, previous: WhoAmIPackContent | undefined) => {
  const same = previous?.roles.find((role) => foldText(role.name) === foldText(name));
  return same?.image === undefined ? {} : { image: same.image };
};

// A hint that breaks the rules costs the role its hint, not its place in the pack.
const roleOf = (spec: RoleSpec, previous: WhoAmIPackContent | undefined) => {
  const base = { name: spec.name, ...pictureOf(spec.name, previous) };
  const hint = spec.hint?.trim() ?? "";
  const withHint = hint === "" ? decodeRole(base) : decodeRole({ ...base, hint });
  return Result.isSuccess(withHint) ? withHint : decodeRole(base);
};

const distinctRoles = (specs: ReadonlyArray<RoleSpec>, previous?: WhoAmIPackContent) => {
  const seen = new Set<string>();
  return specs.flatMap((spec) => {
    const decoded = roleOf(spec, previous);
    if (Result.isFailure(decoded)) return [];
    const key = foldText(decoded.success.name);
    if (seen.has(key)) return [];
    seen.add(key);
    return [decoded.success];
  });
};

const themeOf = (theme: string) => {
  const trimmed = theme.trim().slice(0, THEME_MAX_LENGTH).trim();
  return trimmed === "" ? {} : { theme: trimmed };
};

export const rolesPlan: PlanGame<RolesPlanSpec, WhoAmIPackContent> = {
  spec: RolesPlanSpec,
  content: WhoAmIPackContent,
  fields: [
    "content.theme: the pack's idea in a few words.",
    "content.roles: a list; each role has name: a person, character or thing the whole group",
    "  knows, in its common spelling with no extra words, at most 80 characters; and",
    "  hint (optional): one line for the host, never shown to the player.",
  ].join("\n"),
  size:
    `Write ${DEFAULT_ROLES} roles unless the host wants another number, never fewer than ` +
    `${MIN_ROLES} or more than ${MAX_ROLES}. Every name differs. Mix easy and harder ones.`,
  describe: (content) => ({
    theme: content.theme ?? "",
    roles: content.roles.map((role) =>
      role.hint === undefined ? { name: role.name } : { name: role.name, hint: role.hint },
    ),
  }),
  // A role is a name, not a question; repeats and blanks are already dropped when assembled.
  problems: () => [],
  assemble: (spec, _frame, previous) => ({
    ...themeOf(spec.theme),
    roles: distinctRoles(spec.roles, previous),
  }),
};
