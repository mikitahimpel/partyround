import { Schema } from "effect";
import { defineContent, ImageInput, ImageRef } from "@partyround/game-sdk";
import { normalizeName } from "./cards";
import { RoleName, type DealtRole, type WhoAmIAction } from "./schema";

const MIN_PACK_ROLES = 2;
// A room seats at most 20; a long list lets the deal differ from night to night.
const MAX_PACK_ROLES = 120;
const THEME_MAX_LENGTH = 80;
const HINT_MAX_LENGTH = 160;

const Hint = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(HINT_MAX_LENGTH));
const Theme = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(THEME_MAX_LENGTH));

// Guesses are matched by name ignoring case, so two roles that differ only in case would clash.
const duplicateRoleIssues = (roles: ReadonlyArray<{ readonly name: string }>) => {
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

// Stored packs hold `ImageRef` portraits; authored ones may still ask for a `{ generate }`.
const makePackSchemas = <Image extends Schema.Top>(image: Image) => {
  const role = Schema.Struct({
    name: RoleName,
    hint: Schema.optional(Hint),
    image: Schema.optional(image),
  });
  const content = Schema.Struct({
    theme: Schema.optional(Theme),
    roles: Schema.Array(role).check(
      Schema.isBetweenLength(MIN_PACK_ROLES, MAX_PACK_ROLES),
      Schema.makeFilter(duplicateRoleIssues),
    ),
  });
  return { role, content };
};

const stored = makePackSchemas(ImageRef);

export const PackRole = stored.role;
export type PackRole = typeof PackRole.Type;

export const WhoAmIPackContent = stored.content;
export type WhoAmIPackContent = typeof WhoAmIPackContent.Type;

export const WhoAmIPackInput = makePackSchemas(ImageInput).content;

export const WhoAmIRoundSettings = Schema.Struct({});
export type WhoAmIRoundSettings = typeof WhoAmIRoundSettings.Type;

// The hint stays with the host's pack; only the name and portrait go into the room.
const toDealtRole = ({ name, image }: PackRole): DealtRole =>
  image === undefined ? { name } : { name, image };

export const toConfigure = (content: WhoAmIPackContent): ReadonlyArray<WhoAmIAction> => [
  { _tag: "DealRoles", roles: content.roles.map(toDealtRole) },
];

export const authoringGuide = `Who Am I: every player gets a secret role that everyone else
can see, then takes turns asking yes/no questions until they guess who they are.

A Who Am I pack is a themed list of ${MIN_PACK_ROLES}–${MAX_PACK_ROLES} roles. Give at least as many
roles as players (20–40 is a good size) so every seat gets one and the deal changes between
games; seats left without a role are written by hand.
- name: a person, character or thing the whole group knows, at most 80 characters.
  Guesses match the name ignoring case, so use the common spelling and no extra words.
- hint (optional): one line for the host, never shown to the player who holds the role.
- image (optional): the role's portrait, shown to everyone except the player who holds it,
  as { imageId, alt } from upload_image or { generate: "<prompt>", alt } to have one drawn.
  A recognisable face or object works best; never put the name in the picture.
- theme (optional): the pack's idea, such as "Marvel heroes" or "Famous scientists".
Every name must be distinct. Mix easy and harder roles, all in the pack's language.`;

export const WhoAmIContent = defineContent({
  id: "who-am-i",
  content: WhoAmIPackContent,
  input: WhoAmIPackInput,
  settings: WhoAmIRoundSettings,
  authoringGuide,
  toConfigure,
  summarize: (content) => ({ count: content.roles.length, unit: "roles" }),
  // Roles are names to guess, not questions: nothing to check for repeats.
  questionsOf: () => [],
});
