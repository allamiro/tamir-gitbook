# Restore the orders database

Use this when the orders database is lost or damaged. It takes about 20
minutes. The shop cannot take orders while you work.

> <b class="tg-danger">Danger</b> Step 3 replaces the live database. Take the
> safety copy in step 2 first, even if the data looks broken.

## Before you start

* You can sign in to `db-1` and `web-1`.
* Someone else knows you are doing this.
* You have the time of the last good order.

## Restore

1. Stop the shop, so nobody can place an order.

   ```bash
   ssh web-1 sudo systemctl stop shop
   ```

2. Take a safety copy of what is there now.

   ```bash
   ssh db-1 'pg_dump -Fc orders > /backup/before-restore.dump'
   ```

3. Restore last night's backup.

   ```bash
   ssh db-1 'pg_restore --clean -d orders /backup/nightly.dump'
   ```

4. Start the shop again.

   ```bash
   ssh web-1 sudo systemctl start shop
   ```

## Check it worked

Count the orders. The number should match the last nightly report.

```bash
psql orders -c "select count(*) from orders"
```

> <b class="tg-warning">Warning</b> If the count is lower than the report, stop
> and call the on-call lead. Do not restore a second time.

| Symptom | Likely cause | Next step |
|---------|--------------|-----------|
| `connection refused` | Database still starting | Wait 60 seconds |
| `role does not exist` | New server | Create the `shop` role |
| Count is zero | Empty backup | Use the backup from the day before |
