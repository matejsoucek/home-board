{
  description = ".NET 10 and Angular 22 development environment";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    dotnet-nixpkgs.url = "github:NixOS/nixpkgs/f665af0cdb70ed27e1bd8f9fdfecaf451260fc55";
  };

  outputs = { self, nixpkgs, dotnet-nixpkgs, ... }:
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
        dotnet-pkgs = import dotnet-nixpkgs { inherit system; };

        dotnet = dotnet-pkgs.dotnet-sdk_10;

        in {
          default = pkgs.mkShell {
            name = "dotnet-angular-shell";

            packages = [
              # Backend
              dotnet
              dotnet-pkgs.mono

              # Frontend
              pkgs.nodejs
              pkgs.pnpm
              
              # LaTeX - Docs
              (pkgs.texliveMedium.withPackages (ps: [
                ps.collection-langczechslovak
                ps.enumitem
                ps.minted
                ps.upquote
              ]))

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
