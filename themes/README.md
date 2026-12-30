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

## Available themes

| Theme | File | Look |
|-------|------|------|
| Modern | `themes/modern.css` | Clean light theme: soft sidebar, blue accent, rounded corners, styled hint blocks — the default for this wiki |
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
