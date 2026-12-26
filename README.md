Wallet
======

GraphQL API over a Postgres ledger. `Query.user` returns a user together with
their accounts, and for each account its `balance` and `available`.

## Getting started

```sh
make up     # docker compose up: Postgres + two app replicas behind nginx
make down   # stop and remove containers and volumes
```

Or:

```sh
docker compose up --build
```

The API is served at http://localhost:3000/graphql.

- Use `make up background=yes` to run in the background. Add `log=yes` to follow all logs.
- Both replicas reload changes in `src/`. Run `make logs` to follow them.
- See `prisma/schema.prisma` for the models and `prisma/migrations/` for the data.
- For local editor types, optionally run `npm ci` with Node.js 24.
- Run `make down` to stop the services. The database is preserved.

## The query

```graphql
query {
  user(name: "Alice") {
    name
    accounts {
      id
      currency
      balance
      available
    }
  }
}
```

## Results

Run against the seeded data (`prisma/migrations/20261201132417_data`):

**Alice**

```json
{
  "data": {
    "user": {
      "name": "Alice",
      "accounts": [
        { "id": 101, "currency": "USD", "balance": 5723.68, "available": 5423.68 },
        { "id": 102, "currency": "USD", "balance": 501.23, "available": 301.23 },
        { "id": 103, "currency": "EUR", "balance": 972.62, "available": 972.62 },
        { "id": 104, "currency": "GBP", "balance": 0, "available": 0 }
      ]
    }
  }
}
```

**Bob**

```json
{
  "data": {
    "user": {
      "name": "Bob",
      "accounts": [
        { "id": 201, "currency": "USD", "balance": 620.57, "available": 560.57 },
        { "id": 202, "currency": "EUR", "balance": 309.4, "available": 309.4 },
        { "id": 203, "currency": "EUR", "balance": 150, "available": 116.67 }
      ]
    }
  }
}
```

**Charlie**

```json
{
  "data": {
    "user": {
      "name": "Charlie",
      "accounts": [
        { "id": 301, "currency": "USD", "balance": 1047.23, "available": 1047.23 },
        { "id": 302, "currency": "GBP", "balance": 0, "available": 0 }
      ]
    }
  }
}
```

## How `balance` and `available` are computed

- **`balance`** — settled money only: the sum of `COMPLETED` transactions
  received minus `COMPLETED` transactions sent. `HELD` and `FAILED` do not
  affect it.
- **`available`** — `balance` minus funds locked by *active* outgoing holds.
  A `HELD` transaction is active only while no linked transaction (via
  `parent_id`) has captured it (`COMPLETED`) or voided it (`FAILED`). A
  resolved hold is already reflected in `balance`, so counting it again would
  double-subtract. Incoming holds are not spendable and are not added to
  `available`.
- Amounts are rounded to two decimals.
- `name` is matched exactly and case-sensitively, so `"Alice"` does not match
  the seeded `"alice"` or `"Alice Jr"`.

## Notes on the setup

The application is stateless and the database is the single source of truth,
so both replicas return the same result for the same query. The read path
uses no in-memory cache: nginx load-balances across the replicas round-robin
(no sticky sessions), so a per-process cache would be inconsistent between
them.
