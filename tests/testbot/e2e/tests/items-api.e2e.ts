import { test, expect } from "@playwright/test";
import { listItems, requiredUrl } from "../support/shopping-list-api";

// POST /api/items must keep the qty the request sends: these send the plan's exact requests and read each item back.
const apiUrl = requiredUrl();

let created: number[] = [];

test.afterEach(async ({ request }) => {
  for (const id of created) await request.delete(`${apiUrl}/api/items/${id}`);
  created = [];
});

test("POST with qty 2 answers 201 with the sent name and qty 2", async ({ request }) => {
  const response = await request.post(`${apiUrl}/api/items`, { data: { name: "Milk", qty: 2 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  if (typeof body.id === "number") created.push(body.id);
  expect(typeof body.id).toBe("number");
  expect(body.name).toBe("Milk");
  expect(body.qty).toBe(2);
});

test("an item created with qty 7 is listed by GET /api/items with qty 7", async ({ request }) => {
  const response = await request.post(`${apiUrl}/api/items`, { data: { name: "Bread", qty: 7 } });
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  created.push(id);

  const matches = (await listItems(request, apiUrl)).filter((item) => item.id === id);
  expect(matches).toHaveLength(1);
  expect(matches[0]).toEqual({ id, name: "Bread", qty: 7 });
});

test("qty at the lower limit 1 is accepted and stored as 1", async ({ request }) => {
  const response = await request.post(`${apiUrl}/api/items`, { data: { name: "Egg", qty: 1 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  created.push(body.id);
  expect(body.qty).toBe(1);

  const stored = (await listItems(request, apiUrl)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name: "Egg", qty: 1 });
});

test("a large qty of 1000 is stored as sent", async ({ request }) => {
  const response = await request.post(`${apiUrl}/api/items`, { data: { name: "Rice", qty: 1000 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  created.push(body.id);
  expect.soft(body.qty).toBe(1000);

  const stored = (await listItems(request, apiUrl)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name: "Rice", qty: 1000 });
});

test("an item posted with qty 5 is returned and read back with qty 5, not 1", async ({ request }) => {
  const response = await request.post(`${apiUrl}/api/items`, { data: { name: "Milk", qty: 5 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  created.push(body.id);
  expect.soft(body.qty).toBe(5);

  const stored = (await listItems(request, apiUrl)).find((item) => item.id === body.id);
  expect(stored?.qty).toBe(5);
});
