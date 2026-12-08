![m4code icon](./assets/prod/m4-black-web-icon-192x192.png)

# m4code

m4code is an unofficial fork of T3 Code, the open-source, MIT-licensed control plane for coding agents by T3 Tools, Inc. It is not affiliated with, sponsored by, or endorsed by T3 Tools, Inc.

This fork keeps the core server, web app, and desktop app, with four main changes:

- **No telemetry.** This fork removes analytics, usage reporting, startup heartbeats, and crash or usage pings. Nothing in the app phones home.
- **Local network only.** This fork removes the cloud relay, Durable Objects relay, tunnel, and cloud account features. Remote access works over your own network only: LAN, Tailscale, or SSH to the machine running the server.
- **Mobile compatibility.** This repository drops the iOS and Android apps, while keeping LAN wire compatibility with the official, published T3 Code mobile client.
- **Independent branding.** Visible names and assets use m4 and m4code branding. The m4 mark comes from the sibling project `m4rocks/m4code`.

## Supported agents

m4code drives the coding agents already installed and configured on your machine:

- Claude Code
- Codex
- OpenCode
- Grok Build
- Antigravity
- Kiro
- Pi
- Muse Code
- fx
- Any ACP agent

## CLI and storage

The user-facing CLI command is `m4`. Running `m4` starts the server and opens the web app. An `m4 up` flow serves the instance on your local network for LAN or Tailscale access.

Application data lives in `~/.m4`. Set `M4CODE_HOME` to store data in another directory. Parts of the repository are still mid-rename, so some internal scripts and identifiers may still use older names.

## Mobile compatibility

This repository does not contain the iOS or Android apps. The published T3 Code mobile client remains compatible with an m4code server over your local network.

m4code deliberately keeps the `t3code://pair` link scheme and `.well-known/t3` endpoints for that compatibility. The desktop app uses its own protocol.

## Building from source

m4code has no official downloads or package distributions. There is no install script, no Homebrew, winget, scoop, yay, or Nix package, no npm package, and no app store listing.

To run m4code, build from source or run your own build:

1. Follow [First checkout](./docs/operations/00_development.md#first-checkout) in the development runbook to install dependencies and start the dev runner.
2. Use the root `package.json` scripts for local development and verification, including `dev`, `dev:server`, `dev:web`, `dev:desktop`, `build`, `test`, and `typecheck`.

## Documentation

- [Documentation index](./docs/README.md)
- [Development runbook](./docs/operations/00_development.md)
- [Architecture overview](./docs/internals/01_architecture.md)
- [Contributing](./CONTRIBUTING.md)

## License and trademarks

The source code in this repository is licensed under the [MIT License](./LICENSE).

The MIT License applies only to the source code. T3 Code, the T3 Code name, wordmark, logos, and application icons belong to T3 Tools, Inc. m4code is an unofficial fork and is not affiliated with, sponsored by, or endorsed by T3 Tools, Inc. The upstream trademark policy in [TRADEMARK.md](./TRADEMARK.md) still applies to T3 Tools, Inc.'s marks.
