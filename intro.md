---
layout: home
hero:
  title: "Documentation that keeps up with"
  highlight: "your infrastructure"
  tagline: "Write in Markdown, run one container and get a searchable website."
  quickLinks:
    - { label: "Getting started", link: "chapter-1/getting-started.md" }
    - { label: "Configuration", link: "chapter-2/configuration.md" }
    - { label: "Components", link: "chapter-3/components.md" }
featured:
  - { eyebrow: "Guide", title: "Set up your book", text: "The settings in book.json and the plugins worth knowing.", link: "chapter-2/configuration.md", icon: "sliders" }
  - { eyebrow: "Reference", title: "Building blocks", text: "Callouts, tabs, steps and checklists, each with the Markdown behind it.", link: "chapter-3/components.md", icon: "layers" }
recent: 5
---
# Welcome to Tamir GitBook Wiki

This is a self-hosted GitBook wiki, served by the
[tamir-gitbook-wiki](https://github.com/allamiro/tamir-gitbook) Docker image.

Use the sidebar to browse the chapters, or the search box at the top to find
anything across the whole book.

## What's in this book

* [Chapter 1](chapter-1/README.md) — start here: what you need and how to get going
* [Chapter 2](chapter-2/README.md) — configuring your book to your liking
* [Chapter 3](chapter-3/README.md) — the building blocks and code tools of the Modern Gradient theme

## Editing this wiki

The content is plain Markdown. With the recommended `docker compose` setup the
project directory is mounted into the container, so:

1. Edit any `.md` file (or add new ones and list them in `SUMMARY.md`)
2. Save — live reload rebuilds the book and refreshes your browser
3. Commit and push when you're happy with the result

For everything about the Docker image itself — tags, registries, security,
releases — see the
[project README on GitHub](https://github.com/allamiro/tamir-gitbook#readme).
