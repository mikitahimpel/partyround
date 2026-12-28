export type ContractKind = "schema" | "tokens" | "protocol" | "other";
export type GameKind = "sdk" | "registry" | "game";
export type ServerFeaturePart = "contract" | "implementation";

export type PackageClass =
  | { readonly _tag: "Contract"; readonly kind: ContractKind }
  | { readonly _tag: "ServerInfrastructure" }
  | {
      readonly _tag: "ServerFeature";
      readonly feature: string;
      readonly part: ServerFeaturePart;
    }
  | { readonly _tag: "Client" }
  | { readonly _tag: "Game"; readonly kind: GameKind }
  | { readonly _tag: "Platform"; readonly platform: string };

const SERVER_INFRASTRUCTURE = new Set(["db"]);

const classifyContract = (rest: ReadonlyArray<string>): PackageClass => {
  const [first] = rest;
  if (first === "schema" || first === "tokens" || first === "protocol") {
    return { _tag: "Contract", kind: first };
  }
  return { _tag: "Contract", kind: "other" };
};

const classifyServer = (rest: ReadonlyArray<string>): PackageClass | undefined => {
  const [feature, part] = rest;
  if (feature === undefined) {
    return undefined;
  }
  if (SERVER_INFRASTRUCTURE.has(feature)) {
    return { _tag: "ServerInfrastructure" };
  }
  if (part === "contract") {
    return { _tag: "ServerFeature", feature, part: "contract" };
  }
  return { _tag: "ServerFeature", feature, part: "implementation" };
};

const classifyGame = (rest: ReadonlyArray<string>): PackageClass | undefined => {
  const [id] = rest;
  if (id === undefined) {
    return undefined;
  }
  if (id === "sdk" || id === "registry") {
    return { _tag: "Game", kind: id };
  }
  return { _tag: "Game", kind: "game" };
};

const classifyPlatform = (rest: ReadonlyArray<string>): PackageClass | undefined => {
  const [platform] = rest;
  if (platform === undefined) {
    return undefined;
  }
  return { _tag: "Platform", platform };
};

/** Classifies a package by its folder; packages outside the layout (tools, root) get none. */
export const classifyPackage = (dir: string): PackageClass | undefined => {
  const [area, ...rest] = dir.split("/");
  switch (area) {
    case "contracts":
      return classifyContract(rest);
    case "server":
      return classifyServer(rest);
    case "client":
      return { _tag: "Client" };
    case "games":
      return classifyGame(rest);
    case "platforms":
      return classifyPlatform(rest);
    default:
      return undefined;
  }
};

export const describeClass = (packageClass: PackageClass | undefined): string => {
  if (packageClass === undefined) {
    return "a package outside the layout";
  }
  switch (packageClass._tag) {
    case "Contract":
      return "a contract";
    case "ServerInfrastructure":
      return "server infrastructure";
    case "ServerFeature":
      return packageClass.part === "contract"
        ? `the server feature contract of "${packageClass.feature}"`
        : `the server feature implementation of "${packageClass.feature}"`;
    case "Client":
      return "a client package";
    case "Game":
      return packageClass.kind === "game" ? "a game" : `games/${packageClass.kind}`;
    case "Platform":
      return `the ${packageClass.platform} platform`;
  }
};
