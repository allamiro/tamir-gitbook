# Refunds

Send money back for all or part of a paid order.

## <b class="tg-post">POST</b> /orders/{id}/refund

Leave out `amount` to refund the whole order. A refund takes three to five
working days to reach the customer.

```bash
curl -X POST https://api.example.com/v1/orders/ord_4821/refund \
  -H "Authorization: Bearer $SHOP_KEY" \
  -d '{ "amount": 999 }'
```

## <b class="tg-delete">DELETE</b> /refunds/{id}

Cancels a refund that has not left the bank yet.

> <b class="tg-danger">Danger</b> A cancelled refund cannot be restarted. The
> customer has to be charged and refunded again.
