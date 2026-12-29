# Orders API

Read and create shop orders. Every request goes to
`https://api.example.com/v1` and needs a key in the `Authorization` header.

```bash
curl https://api.example.com/v1/orders \
  -H "Authorization: Bearer $SHOP_KEY"
```

> <b class="tg-warning">Warning</b> Keys can read every order. Keep them on a
> server and out of web pages.

## <b class="tg-get">GET</b> /orders

Lists orders, newest first. Results come 50 at a time. To read the next page,
send the `next` value back as `cursor`.

```bash
curl "https://api.example.com/v1/orders?status=paid&limit=2" \
  -H "Authorization: Bearer $SHOP_KEY"
```

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `status` | string | No | `open`, `paid`, `sent` or `refunded` |
| `limit` | integer | No | 1 to 100. The default is 50 |
| `cursor` | string | No | Where to continue from |
| `placed_after` | date | No | Only orders placed after this day |

### Response

A list of orders and the cursor for the next page. `next` is `null` on the
last page.

```json
{
  "orders": [
    { "id": "ord_4821", "status": "paid", "total": 2450 },
    { "id": "ord_4820", "status": "paid", "total": 999 }
  ],
  "next": "c_9fk2"
}
```

## <b class="tg-post">POST</b> /orders

Creates an order. Send the same `Idempotency-Key` twice and the second call
returns the first order instead of making a new one.

```bash
curl -X POST https://api.example.com/v1/orders \
  -H "Authorization: Bearer $SHOP_KEY" \
  -H "Idempotency-Key: basket-771" \
  -d '{ "items": [{ "isbn": "9780000000019", "count": 2 }] }'
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `items` | array | Yes | At least one `isbn` and `count` |
| `email` | string | No | Where to send the receipt |

## Errors

| Status | Code | What to do |
|--------|------|------------|
| 400 | `bad_request` | Fix the field named in `message` |
| 401 | `bad_key` | Check the key and its spaces |
| 409 | `out_of_stock` | Remove the item and try again |
| 429 | `slow_down` | Wait for the seconds in `Retry-After` |
