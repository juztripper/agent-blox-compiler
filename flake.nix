{
  description = "agent-blox-compiler: TypeScript to Luau for Roblox";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs =
    { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "aarch64-darwin"
      ];
      forAll = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
      manifest = nixpkgs.lib.importTOML ./Cargo.toml;
    in
    {
      packages = forAll (pkgs: {
        default = pkgs.rustPlatform.buildRustPackage {
          pname = "agent-blox-compiler";
          inherit (manifest.workspace.package) version;
          src = self;
          cargoLock = {
            lockFile = ./Cargo.lock;
            allowBuiltinFetchGit = true;
          };
          cargoBuildFlags = [
            "--bin"
            "rbxtsc"
          ];
          nativeBuildInputs = [ pkgs.cmake ];
          dontUseCmakeConfigure = true;
          # the tests link @rbxts packages from npm; CI runs them
          doCheck = false;
          meta.mainProgram = "rbxtsc";
        };
      });

      devShells = forAll (pkgs: {
        default = pkgs.mkShell {
          packages = with pkgs; [
            rustup
            just
            cargo-nextest
            cmake
            nodejs_24
            gh
            git
            sccache
          ];

          # caches compiled crates across checkouts, so a fresh worktree reuses dependency builds
          RUSTC_WRAPPER = "sccache";
        };
      });

      formatter = forAll (pkgs: pkgs.nixfmt-tree);
    };
}
