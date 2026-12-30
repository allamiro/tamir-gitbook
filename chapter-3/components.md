---
description: "Every building block, with its source."
difficulty: beginner
prerequisites:
  - "The modern-gradient plugin in book.json"
---
# Components

## Callouts

> [!NOTE]
> Background the reader may want to know.

Leave a line of text between two callouts, because Markdown joins neighbouring quotes.

> [!TIP]
> A shortcut or a better way.

There are five kinds. The next one is for things that can go wrong.

> [!WARNING]
> Take a backup before you upgrade.

`IMPORTANT` marks what the reader must know, `CAUTION` what can cause damage:

> [!CAUTION]
> This deletes the volume and everything in it.

```markdown
> [!TIP]
> A shortcut or a better way.
```

For a title of your own, use a hint:

{% hint style="success", title="All set" %}
The wiki is running. Open it at <http://localhost:4000>.
{% endhint %}

```markdown
{% hint style="success", title="All set" %}
The wiki is running.
{% endhint %}
```

The styles are `info`, `success`, `warning` and `danger`.

## Tabs

Tabs with the same titles switch together, and the reader's choice is remembered.

{% tabs %}
{% tab title="Linux" %}

```bash
sudo apt-get install -y docker.io
```

{% tab title="macOS" %}

```bash
brew install --cask docker
```

{% tab title="Windows" %}

```console
PS> winget install -e --id Docker.DockerDesktop
```

{% endtabs %}

```markdown
{% tabs %}
{% tab title="Linux" %}
Text or code for Linux.
{% tab title="macOS" %}
Text or code for macOS.
{% endtabs %}
```

## Steps

{% stepper %}
{% step %}

### Get the project

```console
$ git clone https://github.com/allamiro/tamir-gitbook.git
```

{% step %}

### Start the wiki

```console
$ docker compose up -d
```

{% step %}

### Open it

Go to <http://localhost:4000>. Pages reload when you save them.
{% endstepper %}

```markdown
{% stepper %}
{% step %}
### Get the project
Text for the first step.
{% step %}
### Start the wiki
Text for the second step.
{% endstepper %}
```

## Checklist

- [x] The container is running
- [ ] The first page has your title
- [ ] `SUMMARY.md` lists every page

```markdown
- [x] The container is running
- [ ] The first page has your title
```

Ticks last until the page is closed.

## Details

<details>
<summary>What happens to my files?</summary>

<p>They stay in your project folder, which the container opens directly.</p>

</details>

```html
<details>
<summary>What happens to my files?</summary>
<p>They stay in your project folder.</p>
</details>
```

## Keys and paths

Press <kbd>Ctrl</kbd> + <kbd>K</kbd> to search. Settings are in
{% path %}book.json{% endpath %}.

```markdown
Press <kbd>Ctrl</kbd> + <kbd>K</kbd>. Settings are in {% path %}book.json{% endpath %}.
```

## Recently updated

The home page can list the pages changed last. The dates come from git, so the
list only shows in a book that is a git repository. It looks like this:

<ul class="mg-recent">
<li><a href="code.md"><span class="mg-recent-text"><b>Code blocks</b><small>Chapter 3</small></span><time datetime="2026-12-28">28 Dec 2026</time></a></li>
<li><a href="../chapter-2/configuration.md"><span class="mg-recent-text"><b>Configuration</b><small>Chapter 2</small></span><time datetime="2026-12-14">14 Dec 2026</time></a></li>
</ul>
