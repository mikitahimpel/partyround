// Only licences that let anyone show a picture in a game with a credit line. NC and ND variants
// are refused: a party game may be commercial, and a cropped picture is a derivative.
const COMMONS_LICENSE = /^(cc0|pd|cc-by-sa-(\d(?:\.\d)?)|cc-by-(\d(?:\.\d)?))(?:-[a-z]{2,3})?$/;
const OPENVERSE_FAMILIES = new Set(["cc0", "pdm", "by", "by-sa"]);
const VERSION = /^\d(?:\.\d)?$/;

export const PUBLIC_DOMAIN = "Public domain";

/** Licences whose credit must name the author: anything but CC0 and public domain. */
export const needsAuthor = (license: string) => license !== "CC0" && license !== PUBLIC_DOMAIN;

/**
 * The label for a Commons `License` code such as "cc-by-sa-4.0", "cc0" or "pd";
 * undefined when the licence is not one we accept.
 */
export const commonsLicense = (code: string): string | undefined => {
  const match = COMMONS_LICENSE.exec(code.trim().toLowerCase());
  if (match === null) return undefined;
  const [, family, shareAlikeVersion, byVersion] = match;
  if (family === "cc0") return "CC0";
  if (family === "pd") return PUBLIC_DOMAIN;
  if (shareAlikeVersion !== undefined) return `CC BY-SA ${shareAlikeVersion}`;
  return `CC BY ${byVersion}`;
};

/** The label for an Openverse licence and version; undefined when it is not accepted. */
export const openverseLicense = (family: string, version: string | undefined) => {
  const code = family.toLowerCase();
  if (!OPENVERSE_FAMILIES.has(code)) return undefined;
  if (code === "cc0") return "CC0";
  if (code === "pdm") return PUBLIC_DOMAIN;
  if (version === undefined || !VERSION.test(version)) return undefined;
  return code === "by" ? `CC BY ${version}` : `CC BY-SA ${version}`;
};
