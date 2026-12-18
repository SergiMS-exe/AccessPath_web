{
  description = "AccessPath web: Angular 21 / Node.js 24";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    {
      self,
      nixpkgs,
      flake-utils,
    }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs { inherit system; };
      in
      {
        devShells.default = pkgs.mkShell {
          name = "accesspath-web";

          packages = with pkgs; [
            nodejs_24
            git
            curl
            jq
            gnumake
          ];

          # Intencionadamente minimo: el toolchain sale de Nix y las
          # dependencias de node_modules las gestiona npm.
          shellHook = ''
            export TMPDIR="$PWD/.cache/tmp"
            mkdir -p "$TMPDIR"

            echo "accesspath-web: Node $(node --version), npm $(npm --version)"
            echo "  npm install"
            echo "  npm start                     # http://localhost:4200"
            echo "  npm run build && npm test"
          '';
        };

        formatter = pkgs.nixfmt;
      }
    );
}
