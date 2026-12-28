{
  description = "PartyRound toolchain: one Node and pnpm for agents, the owner and CI";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "aarch64-darwin" "x86_64-linux" "aarch64-linux" ];
      forSystems = f: builtins.listToAttrs (map (system: { name = system; value = f system; }) systems);

      # Node and pnpm are the nixpkgs builds the lock pins; `nix flake update` moves them.
      # package.json follows: `engines.node` is a range every pnpm command enforces
      # (engineStrict) and `packageManager` names the pnpm nixpkgs ships.
      mkCi = system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
        in
        {
          node = pkgs.nodejs_26;
          # nixpkgs builds pnpm on its default Node; engineStrict then sees that Node, not ours.
          pnpm = pkgs.pnpm_11.override { nodejs-slim = pkgs.nodejs-slim_26; };
        };

      mkTools = system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
          ci = mkCi system;
        in
        {
          inherit pkgs ci;
          common = [ ci.node ci.pnpm pkgs.jq pkgs.gh pkgs.git pkgs.curl ];
          # The asset scripts (client/display/model/scripts, build-og.sh, build-store-assets.sh).
          media = [ pkgs.librsvg pkgs.ffmpeg ];
          # Expo prebuild runs `pod install`; Xcode itself comes from the Mac.
          tvos = pkgs.lib.optionals pkgs.stdenv.hostPlatform.isDarwin [ pkgs.cocoapods ];
        };

      mkScript = tools: name: runtimeInputs: file:
        tools.pkgs.writeShellApplication {
          inherit name runtimeInputs;
          text = builtins.readFile file;
        };

      mkScripts = system:
        let
          tools = mkTools system;
        in
        {
          gate = mkScript tools "partyround-gate" tools.common ./nix/gate.sh;
          tv-testflight =
            mkScript tools "partyround-tv-testflight" (tools.common ++ tools.tvos) ./nix/tv-testflight.sh;
        };
    in
    {
      devShells = forSystems (system:
        let tools = mkTools system;
        in {
          default = tools.pkgs.mkShellNoCC {
            packages = tools.common ++ tools.media ++ tools.tvos;
          };
        });

      packages = forSystems (system: mkCi system // mkScripts system);

      apps = forSystems (system:
        builtins.mapAttrs
          (_: package: { type = "app"; program = "${package}/bin/${package.name}"; })
          (mkScripts system));

      formatter = forSystems (system: nixpkgs.legacyPackages.${system}.nixpkgs-fmt);
    };
}
