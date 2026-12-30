---
description: "Titles, line numbers, highlighted lines and terminals."
---
# Code blocks

Every code block has buttons to copy it, wrap long lines and show line numbers.

## Title and highlighted lines

{% code title="book.json" lineNumbers="true" highlight="3-4" %}

```json
{
  "title": "My Wiki",
  "plugins": ["modern-gradient"],
  "pluginsConfig": {
    "modern-gradient": { "variant": "premium-developer" }
  }
}
```

{% endcode %}

````markdown
{% code title="book.json" lineNumbers="true" highlight="3-4" %}
```json
{ "title": "My Wiki" }
```
{% endcode %}
````

`highlight` takes single lines and ranges: `"2,5-7"`.

## Terminals

Use `console` for commands with their output. The copy button takes the commands
only, without the prompt and the output:

```console
$ docker compose up -d
[+] Running 1/1
 ✔ Container tamir-gitbook-wiki  Started
$ docker compose ps
```

## Diffs

```diff
 "plugins": [
-  "expandable-chapters",
+  "modern-gradient",
   "highlight"
 ]
```
