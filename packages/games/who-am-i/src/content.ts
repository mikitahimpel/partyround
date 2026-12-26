import { Schema } from "effect";
import { defineContent } from "@partyround/game-core";
import { normalizeName } from "./cards";
import { RoleName, type WhoAmIAction } from "./schema";

const MIN_PACK_ROLES = 2;
// A room seats at most 20; a long list lets the deal differ from night to night.
const MAX_PACK_ROLES = 120;
const THEME_MAX_LENGTH = 80;
const HINT_MAX_LENGTH = 160;

export const PackRole = Schema.Struct({
  name: RoleName,
  hint: Schema.optional(
    Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(HINT_MAX_LENGTH)),
  ),
});
export type PackRole = typeof PackRole.Type;

// Guesses are matched by name ignoring case, so two roles that differ only in case would clash.
const duplicateRoleIssues = (roles: ReadonlyArray<PackRole>) => {
  const seen = new Set<string>();
  return roles.flatMap((role, index) => {
    const key = normalizeName(role.name);
    if (!seen.has(key)) {
      seen.add(key);
      return [];
    }
    return [{ path: [index, "name"], issue: `"${role.name}" is already in the pack` }];
  });
};

export const WhoAmIPackContent = Schema.Struct({
  theme: Schema.optional(
    Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(THEME_MAX_LENGTH)),
  ),
  roles: Schema.Array(PackRole).check(
    Schema.isBetweenLength(MIN_PACK_ROLES, MAX_PACK_ROLES),
    Schema.makeFilter(duplicateRoleIssues),
  ),
});
export type WhoAmIPackContent = typeof WhoAmIPackContent.Type;

export const WhoAmIRoundSettings = Schema.Struct({});
export type WhoAmIRoundSettings = typeof WhoAmIRoundSettings.Type;

export const toConfigure = (content: WhoAmIPackContent): ReadonlyArray<WhoAmIAction> => [
  { _tag: "DealRoles", names: content.roles.map((role) => role.name) },
];

export const authoringGuide = `Who Am I: every player gets a secret role that everyone else
can see, then takes turns asking yes/no questions until they guess who they are.

A Who Am I pack is a themed list of ${MIN_PACK_ROLES}–${MAX_PACK_ROLES} roles. Give at least as many
roles as players (20–40 is a good size) so every seat gets one and the deal changes between
games; seats left without a role are written by hand.
- name: a person, character or thing the whole group knows, at most 80 characters.
  Guesses match the name ignoring case, so use the common spelling and no extra words.
- hint (optional): one line for the host, never shown to the player who holds the role.
- theme (optional): the pack's idea, such as "Marvel heroes" or "Famous scientists".
Every name must be distinct. Mix easy and harder roles, all in the pack's language.`;

export const WhoAmIContent = defineContent({
  id: "who-am-i",
  content: WhoAmIPackContent,
  settings: WhoAmIRoundSettings,
  authoringGuide,
  toConfigure,
  summarize: (content) => ({ count: content.roles.length, unit: "roles" }),
});
