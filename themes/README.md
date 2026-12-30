# Themes

Ready-made looks for your wiki. Every theme is a single CSS file with its
palette in variables at the top, so recolouring one is a two-line edit.

## Applying a theme

Point `book.json` at the CSS file:

```json
{
  "styles": {
    "website": "themes/apple.css"
  }
}
```

That is the whole mechanism — `styles.website` is a path, relative to your
book's root, to a stylesheet loaded after GitBook's own. Then:

- **With live reload running** (`docker compose up -d`), just save `book.json`;
  the page reloads with the new theme.
- **Otherwise**, restart the container: `docker compose restart`.
- **For a static site**, rebuild: `gitbook build`.

To go back to the stock GitBook look, remove the `styles` entry entirely.

Other formats can have their own stylesheet if you generate them —
`"styles": { "website": "themes/apple.css", "pdf": "themes/print.css" }`.

This wiki itself uses the full Modern Gradient theme, which is a plugin; see
[Modern Gradient (full)](#modern-gradient-full).

## Available themes

| Theme | File | Look |
|-------|------|------|
| Modern | `themes/modern.css` | Clean light theme: soft sidebar, blue accent, rounded corners, styled hint blocks |
| Modern Dark | `themes/modern-dark.css` | The same design in dark mode |
| Gradient | `themes/gradient.css` | Modern with a violet-to-blue gradient header band and gradient page titles |
| Apple | `themes/apple.css` | apple.com's documentation style: San Francisco type with tight tracking, large light headings, lots of whitespace, soft grey code panels and a translucent header |
| GitHub | `themes/github.css` | GitHub's own repository/docs look: Primer greys, underlined `h1`/`h2`, boxed code, zebra-striped tables |
| Modern Gradient | `themes/modern-gradient.css` | Indigo-to-sky gradient accents on soft surfaces, gradient page titles, card-style callouts and code blocks; follows the OS light/dark setting. CSS-only edition of the `modern-gradient` plugin (the plugin adds the mode toggle, bundled fonts, code-block tools, tabs, steppers, page table of contents and Ctrl/Cmd-K search) |
| Handbook | `themes/handbook.css` | For company and team wikis: warm paper, brick red, large book-style titles, comfortable long reading |
| API Reference | `themes/api-reference.css` | For developer docs: pine green, dense tables, dark code beside the text that explains it on wide screens |
| Runbook | `themes/runbook.css` | For operations guides: dark, signal orange, large numbered steps, danger boxes that cannot be missed |
| Dracula | `themes/dracula.css` | The well-known dark palette, for developer books. Sepia is its light version, Alucard |
| Classic | *(remove the `styles` entry)* | The original GitBook 3.x look |

### Handbook

![Handbook theme: a time-off policy on warm paper with a large serif title](../docs/images/themes/handbook.png)

### API Reference

![API Reference theme: an endpoint with its request in a dark panel on the right](../docs/images/themes/api-reference.png)

### Runbook

![Runbook theme: a striped danger box above large numbered steps on a dark page](../docs/images/themes/runbook.png)

One click on a command selects all of it, ready to copy. The theme is dark by
default; the Sepia reading mode is its light version.

### Dracula

![Dracula theme: API documentation in purple, pink and green on a dark page](../docs/images/themes/dracula.png)

## Modern Gradient (full)

The `modern-gradient` plugin is the complete theme: a home page layout, light and
dark mode, search with Ctrl/Cmd-K, a contents list beside each page, collapsible
chapters, a menu drawer on phones and tools on every code block. It is part of the
image and off until a book lists it:

```json
{
  "plugins": ["-sharing", "search", "highlight", "modern-gradient"],
  "pluginsConfig": {
    "modern-gradient": {
      "variant": "premium-developer",
      "subtitle": "Self-hosted docs",
      "editUrl": "https://github.com/you/your-docs/edit/main/"
    }
  }
}
```

Remove `styles.website` and `expandable-chapters` from `book.json` when you turn it
on. After an image update, refresh your plugins with
`docker compose down -v && docker compose up -d`.

| Setting | Meaning |
|---------|---------|
| `variant` | `premium-developer` (default), `premium`, `developer` or `minimal` |
| `subtitle` | A short line under the book title |
| `editUrl` | Start of the "Edit this page" link; the page's path is added to it. Without it there is no link |

Fonts and scripts are served by your own site, and the pages stay readable without
JavaScript. If you only want the colours, use `themes/modern-gradient.css` as a
[normal theme](#applying-a-theme) instead of the plugin, not with it.

### Writing with it

[Chapter 3 of the sample book](../chapter-3/README.md) shows each of these.

| Block | Markdown |
|-------|----------|
| Callout | `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]`, then the text on the next quoted line |
| Callout with a title | `{% hint style="success", title="Saved" %}` … `{% endhint %}`; styles `info`, `success`, `warning`, `danger` |
| Tabs | `{% tabs %}`, then `{% tab title="Linux" %}` for each tab, `{% endtabs %}` |
| Steps | `{% stepper %}`, then `{% step %}` for each step, `{% endstepper %}` |
| Code options | `{% code title="book.json" lineNumbers="true" highlight="3-4" %}` around a code block, then `{% endcode %}` |
| Terminal | A code block with the language `console`: copying takes the commands only |
| Checklist | `- [ ] To do` and `- [x] Done` |
| Path | `{% path %}book.json{% endpath %}` |

Leave an empty line between two blocks. A checklist item cannot hold a nested list,
and a code title cannot contain `{{`.

Front matter adds details to a page. Every key is optional:

```yaml
---
description: "One line for the home page card."
icon: rocket
difficulty: beginner          # or intermediate, advanced
readingTime: false            # hide "5 min read"
prerequisites:
  - "Docker 24 or later"
---
```

### Home page

Put `layout: home` in the front matter of your book's first page. The page's own
text follows below the generated sections. Every other key is optional:

```yaml
---
layout: home
hero:
  title: "Documentation that keeps up with"
  highlight: "your infrastructure"    # in gradient colours after the title
  tagline: "Install guides and runbooks."
  badge: "New"                        # small label above the title;
  badgeText: "Runs on Node 24"        # needs both lines
  search: true                        # false hides the search button
  quickLinks:
    - { label: "Install", link: "install.md" }
categories: auto                      # one card per chapter; false hides them
featured:
  - { eyebrow: "Guide", title: "First steps", text: "Ten minutes.", link: "install.md", icon: "rocket" }
recent: 5                             # pages changed last; 0 hides them
---
```

Links start at the book's root. For cards of your own, replace `auto` with a list
of `{ title, description, icon, link }`. The dates of recent pages come from git;
the list is left out when every page has the same date.

Icons: `rocket`, `book`, `sliders`, `code`, `terminal`, `wrench`, `shield`,
`server`, `database`, `cloud`, `palette`, `file`, `folder`, `sparkle`, `alert`,
`layers`, `git`, `search`, `link`, `info`, `bulb`, `danger`, `clock`, `calendar`,
`pencil`, `list`, `linux`, `apple`, `windows`.

Source: [`gitbook-plugin-modern-gradient/`](../gitbook-plugin-modern-gradient/).

## Try themes from the menu

The `theme-menu` plugin lists the themes of your book in the `A` menu of your
local preview, so you can try them on your own pages:

```json
{
  "plugins": ["theme-menu"]
}
```

Pick a theme, then press **Keep** to copy the line for `book.json`. The list
shows every stylesheet in your book's `themes/` folder.

It is part of the image and off by default. After an image update, refresh your
plugins with `docker compose down -v && docker compose up -d`.

Readers of your published site do not see the list. To let them choose between
some themes, name those:

```json
{
  "pluginsConfig": {
    "theme-menu": { "readers": ["themes/handbook.css", "themes/dracula.css"] }
  }
}
```

The preview also shows **Unlock more themes**, a window with paid themes that
are not part of this project's open-source edition. `"unlock": false` in the
same settings removes it.

Source: [`gitbook-plugin-theme-menu/`](../gitbook-plugin-theme-menu/).

## Callouts and labels

Handbook, API Reference, Runbook and Dracula share a small set of labels. Put one at
the start of a quote to make a callout, or before a path to mark an API method:

```markdown
> <b class="tg-warning">Warning</b> Take a backup first.

## <b class="tg-get">GET</b> /orders
```

| Use | Classes |
|-----|---------|
| Callouts | `tg-note`, `tg-tip`, `tg-warning`, `tg-danger` |
| API methods | `tg-get`, `tg-post`, `tg-put`, `tg-delete` |

Keep some text between two callouts, because Markdown joins neighbouring
quotes into one. To colour one word of a page title, write
`# Welcome to *Harbour* Street`.

These four themes need a browser from 2024 or later (Chrome or Edge 120,
Safari 17.2, Firefox 121).

## Changing the accent colour

Each theme defines its palette in CSS variables at the top of the file.
Change the accent in one place and everything follows — links, the active
sidebar item, code chips, the footer:

```css
:root {
    --tg-accent: #0071e3;                      /* your brand colour */
    --tg-accent-soft: rgba(0, 113, 227, 0.08); /* same colour, low alpha */
}
```

Handbook, API Reference, Runbook and Dracula work out `--tg-accent-soft` for you, so
there it is one line. They also hold a palette for the Sepia and Night reading
modes, just below the first one; change the accent there too.

The full set: `--tg-accent`, `--tg-accent-soft`, `--tg-bg`, `--tg-sidebar-bg`,
`--tg-border`, `--tg-text`, `--tg-muted`, `--tg-radius`, `--tg-font`,
`--tg-mono`.

## Reader-side modes

Independent of the theme, readers can use the built-in font-settings toggle
(the `A` button in the toolbar) to switch between White, Sepia and Night
reading modes and adjust the font family and size. If you ship
`modern-dark.css`, treat it as the site's default look rather than combining
it with the Night reading mode.

## Attribution footer

The image bundles a small `site-footer` plugin that appends a line like
*Built with ♥ by Your Name · Powered by GitBook* to the bottom of every page.
It does nothing until a book opts in, so no one inherits someone else's
footer:

```json
{
  "plugins": ["site-footer"],
  "pluginsConfig": {
    "site-footer": {
      "author": "Your Name",
      "url": "https://github.com/you",
      "prefix": "Built with",
      "heart": true,
      "poweredBy": true
    }
  }
}
```

`url` is optional (the name renders as plain text without it), `prefix`
defaults to "Built with", and `heart: false` drops the ♥. `poweredBy: true`
adds a *Powered by GitBook* credit linking to the
[GitBook project](https://github.com/GitbookIO/gitbook); pass an object
(`{ "label": "…", "url": "…" }`) to point it elsewhere. Either half can be
used on its own. The footer picks up the current theme's border, muted-text
and accent colours automatically, and is written into the HTML at build time
— so it survives `gitbook build` and needs no JavaScript.

Source: [`gitbook-plugin-site-footer/`](../gitbook-plugin-site-footer/).

## Make your own

[`docs/theme-sample/`](../docs/theme-sample/) is a small book that uses every
element a theme has to style. Build it with your theme, without installing
GitBook:

```bash
scripts/preview-theme.sh themes/handbook.css preview
npx serve preview
```

Copy any theme file, adjust the variables and rules, save it under `themes/`,
and point `book.json` at it. The classic GitBook DOM you are styling:

| Selector | Part of the page |
|----------|------------------|
| `.book-summary` | the sidebar |
| `.book-summary ul.summary li.active > a` | the current page in the sidebar |
| `.book-header` | the top bar |
| `.markdown-section` | the page content |
| `.markdown-section pre` / `code` | code blocks and inline code |
| `#book-search-input` | the search box |
| `.navigation` | the previous/next chevrons |
| `.site-footer` | the attribution footer, if enabled |
