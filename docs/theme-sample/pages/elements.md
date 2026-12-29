# Every element

This page holds one of everything a theme has to style. It has **bold text**,
*emphasis*, ~~struck text~~, `inline code`, a [link to the first page](../README.md), a key such
as <kbd>Ctrl</kbd> + <kbd>K</kbd>, and a footnote.[^1]

## Second-level heading

Text under a second-level heading.

### Third-level heading

Text under a third-level heading.

#### Fourth-level heading

Text under a fourth-level heading.

##### Fifth-level heading

Text under a fifth-level heading.

###### Sixth-level heading

Text under a sixth-level heading.

## Lists

* Fiction
* Non-fiction
  * History
  * Travel
    * Coast and sea
* Maps

Opening the shop:

1. Unlock the side door.
2. Turn on the lights.
   1. Front window first.
   2. Then the stairs.
3. Count the till.

## Callouts

> A plain quote, with no label. Someone said this, and it was worth keeping.

Blocks need some text between them, or Markdown joins them into one.

> <b class="tg-note">Note</b> Something worth knowing before you go on.

Then a tip.

> <b class="tg-tip">Tip</b> A quicker or better way to do the same thing.

Then a warning.

> <b class="tg-warning">Warning</b> This can go wrong. Read it before the next
> step.

And the most serious one.

> <b class="tg-danger">Danger</b> This deletes data and cannot be undone.

## Code

```js
// Total for a basket, in pence
function total(items, discount = 0) {
  const sum = items.reduce((n, item) => n + item.price * item.count, 0);
  return Math.round(sum * (1 - discount)); // never negative
}
```

```bash
# Count the orders placed today
psql orders -c "select count(*) from orders where placed_at > current_date"
```

```json
{ "id": "ord_4821", "paid": true, "total": 2450, "note": null }
```

```text
A line that is much longer than the column, so the block has to scroll sideways on its own and must never push the whole page wider than the screen.
```

## Tables

| Format | Pages | Price | In stock | Notes |
|:-------|------:|------:|:--------:|-------|
| Paperback | 320 | 9.99 | Yes | Reprinted every spring |
| Hardback | 336 | 18.50 | Yes | Cloth cover, ribbon marker |
| Large print | 512 | 14.00 | No | Back in February |
| Audiobook | | 12.00 | Yes | 9 hours 40 minutes, two readers |

## Labels

<b class="tg-get">GET</b> <b class="tg-post">POST</b>
<b class="tg-put">PUT</b> <b class="tg-delete">DELETE</b>
<b class="tg-note">Note</b> <b class="tg-tip">Tip</b>
<b class="tg-warning">Warning</b> <b class="tg-danger">Danger</b>

## Images

![Harbour Street at dusk, with the lighthouse behind the shops](../images/harbour.svg)

---

Text after a divider, ending with a long address:
<https://example.com/a/very/long/path/that/keeps/going/without/any/spaces/until/it/has/to/wrap/somewhere>

[^1]: Footnotes sit at the end of the page and link back.
