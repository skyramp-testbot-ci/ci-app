# Shopping list

A tiny web app: one page and a small JSON API. Data is kept in memory.

## Run

```
docker compose up --build
```

The app is ready when `GET http://localhost:3000/health` returns 200 with `{"status": "ok", "items": <count>}`, where `items` is how many items the list holds.

## API

- `GET /api/items` lists items.
- `POST /api/items` with `{"name": "Milk", "qty": 2}` adds one. `name` is required; `qty` is a whole number of at least 1.
- `DELETE /api/items/{id}` removes one.
