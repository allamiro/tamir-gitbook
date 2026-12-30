<div align="center">

<img src="docs/images/book-icon.svg" alt="Tamir GitBook icon: an open book with the letter T" width="110">

# Tamir GitBook

**Self-host classic GitBook wikis on current Node.js.**<br>
Write Markdown, start one container, and read your book at `localhost:4000`.

<p>
  <a href="https://github.com/allamiro/tamir-gitbook/actions/workflows/docker-publish.yml"><img src="https://github.com/allamiro/tamir-gitbook/actions/workflows/docker-publish.yml/badge.svg" alt="Build and publish status"></a>
  <a href="https://github.com/allamiro/tamir-gitbook/actions/workflows/docker-image.yml"><img src="https://github.com/allamiro/tamir-gitbook/actions/workflows/docker-image.yml/badge.svg" alt="CI status"></a>
  <a href="https://github.com/allamiro/tamir-gitbook/actions/workflows/tests.yml"><img src="https://github.com/allamiro/tamir-gitbook/actions/workflows/tests.yml/badge.svg" alt="Tests status"></a>
</p>
<p>
  <a href="https://github.com/allamiro/tamir-gitbook/releases"><img src="https://img.shields.io/github/v/release/allamiro/tamir-gitbook?logo=github" alt="Latest release"></a>
  <a href="https://hub.docker.com/r/allamiro1/tamir-gitbook-wiki"><img src="https://img.shields.io/docker/pulls/allamiro1/tamir-gitbook-wiki?logo=docker" alt="Docker pulls"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-blue.svg" alt="License: Apache 2.0"></a>
</p>

[Quick start](#-quick-start) &nbsp;&nbsp; [Themes](themes/README.md) &nbsp;&nbsp; [Command line](#-maintained-gitbook-cli) &nbsp;&nbsp; [Security](#-security) &nbsp;&nbsp; [Troubleshooting](#-troubleshooting-this-image)

<img src="docs/images/wiki-screenshot.png" alt="The sample wiki in a browser: chapters in the sidebar, and a home page with a large search box and a card for each chapter" width="820">

</div>

## Why this project

The original `gitbook-cli` was deprecated years ago and breaks on every Node newer than 10, because of the npm version bundled inside it. This project maintains a replacement, so the GitBook 3.2.3 engine installs, builds and serves on today's Node.

- **Same commands.** `gitbook build` and `gitbook serve` work as before, on Node 10 through 26.
- **Two ways to run it.** Use the lightweight [Docker image](#-quick-start) on Node.js LTS (24), or install the [command line package](#-maintained-gitbook-cli) with npm.
- **Kept patched.** The image is checked for known vulnerabilities every day and [rebuilt when a fix is available](#-security).

Did an error like `cb.apply is not a function` or `primordials is not defined` bring you here? See [Legacy GitBook errors this project fixes](#-legacy-gitbook-errors-this-project-fixes).

## 🔎 Quick reference

| | |
|---|---|
| 🐳 **Docker Hub** | [`allamiro1/tamir-gitbook-wiki`](https://hub.docker.com/r/allamiro1/tamir-gitbook-wiki) |
| 📦 **GHCR** | `ghcr.io/allamiro/tamir-gitbook-wiki` |
| 🏗️ **Architectures** | `linux/amd64`, `linux/arm64` — both built on native runners (no QEMU) |
| 🔌 **Ports** | `4000` (site), `35729` (LiveReload) |
| 🐞 **Issues** | https://github.com/allamiro/tamir-gitbook/issues |
| 👤 **Maintainer** | Tamir Suliman |

## 🏷️ Supported tags

Versions are cut weekly from `main` (Conventional Commits: `feat:` bumps minor, `fix:` bumps patch).

| Tag | Meaning | Use it when |
|-----|---------|-------------|
| `x.y.z` (e.g. `1.0.0`) | Immutable release | Production — pin the full version |
| `x.y`, `x` | Rolling within minor / major | You want patch/minor updates automatically |
| `latest` | Last successful build of `main` | Trying things out |
| `main` | Same as `latest` | — |
| `sha-<shortsha>` | Exact commit build | Audits, reproducible pipelines, rollback |

Each release also appears on the [GitHub Releases](https://github.com/allamiro/tamir-gitbook/releases) page with generated changelog notes.

## 🚀 Quick Start

### Option 1 — docker compose (recommended for editing)

```bash
git clone https://github.com/allamiro/tamir-gitbook.git
cd tamir-gitbook

docker compose up -d
```

This pulls the published multi-arch image, starts the GitBook server, and serves your book at http://localhost:4000 with live reload. Because the project directory is bind-mounted into the container, edits to your Markdown files show up immediately.

Pin a version or switch registries with `TAMIR_GITBOOK_IMAGE`:

```bash
TAMIR_GITBOOK_IMAGE=ghcr.io/allamiro/tamir-gitbook-wiki:1.0.2 docker compose up -d
```

To build the image from local sources instead (image development), use the dev override:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

### Option 2 — pull the published image

```bash
# From Docker Hub
docker run -d -p 4000:4000 -p 35729:35729 \
  -v "$(pwd)":/gitbook -v gitbook_modules:/gitbook/node_modules \
  allamiro1/tamir-gitbook-wiki:latest

# Or from GitHub Container Registry
docker run -d -p 4000:4000 -p 35729:35729 \
  -v "$(pwd)":/gitbook -v gitbook_modules:/gitbook/node_modules \
  ghcr.io/allamiro/tamir-gitbook-wiki:latest
```

Run this from any directory containing a GitBook project (`book.json` + `SUMMARY.md`); omit both volume mounts to serve the sample content baked into the image. The `gitbook_modules` named volume matters when bind-mounting: it re-exposes the plugins baked into the image, which the bind mount would otherwise mask (without it, GitBook exits with `Couldn't locate plugins …`). Both registries carry identical multi-arch images — Apple Silicon and other arm64 hosts pull the native `linux/arm64` build automatically.

### Option 3 — build locally

```bash
docker build -t tamir-gitbook-wiki .
docker run -d -p 4000:4000 -p 35729:35729 -v "$(pwd)":/gitbook tamir-gitbook-wiki
```

## ⚙️ Runtime options reference

| | |
|---|---|
| **Ports** | `4000` — the book site · `35729` — LiveReload (publish it 1:1, i.e. `-p 35729:35729`, or auto-refresh won't connect) |
| **Volumes** | `/gitbook` — bind-mount your book directory (needs `book.json` + `SUMMARY.md`) · `/gitbook/node_modules` — mount a named volume here whenever you bind-mount `/gitbook`, it re-exposes the baked-in plugins |
| **Environment** | `TAMIR_GITBOOK_IMAGE` (compose only) — pin a version or switch registry, e.g. `ghcr.io/allamiro/tamir-gitbook-wiki:2.2.0` |
| **Commands** | default `gitbook serve` · `gitbook build` (static site → `_book/`) · `gitbook install` (install plugins from `book.json`) · `gitbook ls-remote`, `fetch <ver>`, `ls`, `uninstall <ver>` |
| **Health** | built-in `HEALTHCHECK` polls the site — wait for `healthy` in `docker ps` |
| **User / arch** | runs as root (docs-serving convenience) · `linux/amd64` + `linux/arm64` manifests, native on Apple Silicon |

Common one-liners:

```bash
# Serve the sample book baked into the image (no mounts)
docker run -d -p 4000:4000 allamiro1/tamir-gitbook-wiki:latest

# Serve your own book with live reload
docker run -d -p 4000:4000 -p 35729:35729 \
  -v "$(pwd)":/gitbook -v gitbook_modules:/gitbook/node_modules \
  allamiro1/tamir-gitbook-wiki:latest

# One-off static build of the current directory (output in ./_book)
docker run --rm -v "$(pwd)":/gitbook -v gitbook_modules:/gitbook/node_modules \
  allamiro1/tamir-gitbook-wiki:latest gitbook build

# Pin an immutable release, from GHCR
docker run -d -p 4000:4000 ghcr.io/allamiro/tamir-gitbook-wiki:2.2.0
```

## 🗂️ Project structure

```text
.
├── book.json          # GitBook configuration (plugins, theme, PDF settings)
├── README.md          # Introduction page
├── SUMMARY.md         # Table of contents
├── chapter-1/         # Chapter 1 content
│   ├── README.md
│   └── getting-started.md
├── chapter-2/         # Chapter 2 content
│   ├── README.md
│   └── configuration.md
└── gitbook-cli/       # Vendored, maintained GitBook CLI source (built into the image)
```

## ✏️ Customizing content

1. Edit Markdown files in the project directory — live reload picks up changes automatically
2. Modify `book.json` to configure plugins and settings
3. Update `SUMMARY.md` to change the table of contents
4. Pick a look from [`themes/`](themes/) — ready-made themes inspired by today's GitBook.com (Modern, Modern Dark, Gradient, Modern Gradient, Apple, GitHub, or the classic default) or made for one kind of book (Handbook, API Reference, Runbook, Dracula), selected with one line in `book.json` and customizable via CSS variables; see [themes/README.md](themes/README.md). The sample book uses the full [Modern Gradient theme](themes/README.md#modern-gradient-full): home page, dark mode, Ctrl/Cmd-K search, tabs, steps and callouts
5. Add an attribution footer (*Built with ♥ by Your Name*) with the bundled `site-footer` plugin — opt-in per book, see [themes/README.md](themes/README.md#attribution-footer)

Build other outputs from inside the running container:

```bash
# Static HTML site → _book/  (ideal for production hosting behind any web server)
docker compose exec gitbook gitbook build

# Install/refresh plugins declared in book.json
docker compose exec gitbook gitbook install
```

## 🔄 Versioning & releases

Every merge to `main` publishes rolling multi-arch images (`latest`, `main`, `sha-*`) to **GHCR** and **Docker Hub**. Versioned releases are **batched**: the Auto-tag workflow runs weekly (and on demand from the Actions tab) and groups everything merged since the previous tag into one release —

1. **Auto-tag** — a semantic version tag (`vX.Y.Z`) is computed from the Conventional Commit messages in the batch (highest bump wins), and a GitHub Release with generated notes covering all changes is created.
2. **Build & Publish** — multi-arch images (`linux/amd64` + `linux/arm64`, each built on native runners) are pushed to both registries with the versioned tag set (`x.y.z`, `x.y`, `x`).
3. Published manifests are **signed with cosign** and **scanned with Trivy**, with results uploaded to the [Security tab](https://github.com/allamiro/tamir-gitbook/security).

## 🔐 Security

- 🛡️ **Trivy scans** run on every published image and weekly against `latest`; findings appear under Security → Code scanning. The image aims for **zero open CRITICAL/HIGH findings**: the Alpine base packages are upgraded to their latest security releases at build time (the official `node` image can lag Alpine's fixes), and every patchable package in the legacy engine tree is replaced with a fixed release at build time ([`scripts/patch-vulnerable-deps.sh`](scripts/patch-vulnerable-deps.sh)); the findings with no usable fix are risk-assessed and documented in [`.trivyignore`](.trivyignore).
- 🔄 **Daily security refresh**: when the published image has a finding, a workflow rebuilds it with current packages, smoke-tests it and publishes it; updates for nested npm packages are tested and proposed automatically ([`security-refresh.yml`](.github/workflows/security-refresh.yml)).
- ✍️ **Cosign signatures** (keyless, GitHub OIDC) on every published manifest:

  ```bash
  cosign verify ghcr.io/allamiro/tamir-gitbook-wiki:latest \
    --certificate-identity-regexp 'https://github.com/allamiro/tamir-gitbook/' \
    --certificate-oidc-issuer https://token.actions.githubusercontent.com
  ```

- ⚠️ **Know what you are running:** the runtime is current Node LTS (24) and the CLI is maintained here, but the GitBook 3.2.3 *engine* is legacy code, unmaintained upstream. Treat this image as a documentation-serving convenience for trusted networks; for public hosting, export static HTML with `gitbook build` and serve it with any web server.
- 📄 See [SECURITY.md](SECURITY.md) for the vulnerability reporting process.

## 🩺 Troubleshooting (this image)

### Site not reachable right after start

`gitbook serve` rebuilds the book on startup, which can take a few seconds (longer for large books). The container ships a `HEALTHCHECK`; wait for `docker ps` to report `healthy`.

### `Error: Couldn't locate plugins "…", Run 'gitbook install'`

You bind-mounted a directory over `/gitbook`, which hides the plugins baked into the image. Add the named volume from the [runtime options](#️-runtime-options-reference): `-v gitbook_modules:/gitbook/node_modules`. After upgrading to a new image version, refresh it with `docker compose down -v && docker compose up -d`.

### Live reload not working

Make sure port `35729` is published **1:1** (`-p 35729:35729` — the page's reload client connects to that exact port) and the project directory is bind-mounted (`-v "$(pwd)":/gitbook`).

## 🚑 Legacy GitBook errors this project fixes

If a web search for one of these classic errors brought you here: they all come from the **abandoned upstream toolchain** (`npm install -g gitbook-cli` from the npm registry), and none of them occur with this image or this repo's [maintained CLI](#-maintained-gitbook-cli) — switching is the fix.

| Error | Cause in the abandoned toolchain | Fixed here by |
|---|---|---|
| `TypeError: cb.apply is not a function` (graceful-fs polyfills.js) | The old CLI bundles a programmatic npm whose `graceful-fs` monkey-patches `fs` APIs removed in Node 12+ | Maintained CLI 3.x removed the bundled npm entirely (spawns your system npm) |
| `ReferenceError: primordials is not defined` | Same bundled graceful-fs, hitting Node 12+ internals | Same fix |
| `Error: The programmatic API was removed in npm v8.0.0` | Old CLI `require()`s npm as a library, which npm ≥ 8 forbids | Same fix |
| `gitbook serve` dies on page refresh (`Cannot read properties of undefined (reading 'etag')`, connection reset) | The engine's 2016-era `send` reads `res._headers`, removed in modern Node — any browser cache revalidation kills the process | Engine auto-patched: at image build, and by CLI ≥ 3.1.0 on every `gitbook fetch` |
| "GitBook doesn't work on Node 12 / 14 / 16 / 18 / 20 / 22 / 24" | All of the above compounded | The full stack — CLI + GitBook 3.2.3 engine — is CI-tested on Node 10, 22, 24, and 26 |

## 🧰 Maintained GitBook CLI

Upstream [GitbookIO/gitbook-cli](https://github.com/GitbookIO/gitbook-cli) is deprecated, so this repository **owns and maintains its own copy** in [`gitbook-cli/`](gitbook-cli/) — the image installs the CLI from that directory, not from npm. What the maintained line (currently **3.1.x**) delivers:

- **Runs on modern Node** — the bundled programmatic `npm` (the source of the infamous `cb.apply` crash) was replaced with spawning the system npm; works with npm 6 through 12+
- **Auto-patches the engine**: `gitbook fetch` applies Node compatibility fixes to the installed GitBook 3.2.3 engine, so `build` and `serve` work on current Node — the full stack is CI-tested on Node 10, 22, 24, and 26
- Vulnerable dependencies replaced or bumped (`optimist`→`minimist`, `lodash`, `semver`, `tmp`, `commander`, `q`); `npm audit` on runtime deps: **0 vulnerabilities**
- Unit tests run in CI on every PR; see the [changelog](gitbook-cli/README.md) for the full version history

**Versioning note:** upstream's CLI stopped at 2.3.2 — our maintained line continues from **3.0.0** upward (independent of this repo's release tags, which version the whole project).

**Install the CLI as a package** (outside Docker): each [release](https://github.com/allamiro/tamir-gitbook/releases) attaches a `gitbook-cli-vX.Y.Z.tgz` tarball — grab the URL of the latest one from the releases page:

```bash
npm install -g https://github.com/allamiro/tamir-gitbook/releases/download/<release-tag>/gitbook-cli-<release-tag>.tgz
# or from a clone:
npm install -g ./tamir-gitbook/gitbook-cli
```

## 🛠️ Technical notes

- Built on current Node.js LTS (`node:24-alpine`) — possible because the maintained CLI removed the bundled npm that broke GitBook on Node 12+
- The GitBook CLI is installed from this repo's maintained source, never the abandoned npm registry package
- Pre-configured plugins: search, expandable chapters, syntax highlighting, back-to-top button
- Container `HEALTHCHECK` polls the site so orchestrators can detect a failed build

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) — commit messages follow Conventional Commits since they drive automatic versioning. Please also read the [Code of Conduct](CODE_OF_CONDUCT.md).

## 📄 License

**Apache License 2.0** — see [LICENSE](LICENSE) and [NOTICE](NOTICE). Everything this project ships today (the image, the CLI, the patches, the themes, the pipeline) is open source and free for any use, including commercial.

The project is *open core*: a separate [`ee/`](ee/) directory is reserved for future enterprise features under a [commercial license](LICENSE-EE) — free for personal, lab and educational use, paid for production and business use. Enterprise features are additive only; the open-source edition is complete on its own and never has functionality removed to sell back. See [COMMERCIAL.md](COMMERCIAL.md). Nothing has been built there yet.
