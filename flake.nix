{
  description = ".NET 10 and Angular 22 development environment";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs, ... }:
    let
      supportedSystems = [
        "aarch64-darwin"
        "aarch64-linux"
        "x86_64-darwin"
        "x86_64-linux"
      ];
      forAllSystems = nixpkgs.lib.genAttrs supportedSystems;
    in {
      devShells = forAllSystems (system: let
        pkgs = import nixpkgs { inherit system; };

        dotnet = pkgs.dotnet-sdk_10;

        in {
          default = pkgs.mkShell {
            name = "dotnet-angular-shell";

            packages = [
              # Backend
              dotnet
              pkgs.mono

              # Frontend
              pkgs.nodejs
              pkgs.pnpm
              
              # Utilities
              pkgs.fish
            ];

            shellHook = ''
              # export dotnet path
              export DOTNET_ROOT=${dotnet}
              
              # export pnpm libraries
              export PATH="$PWD/frontend/node_modules/.bin:$PATH"
            '';
          };
        }
      );
    };
}