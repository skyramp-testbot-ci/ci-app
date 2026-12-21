// POST /api/items keeps the qty the caller sends, and GET /api/items lists it with that qty.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName } from "../support/shopping-list-api";

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

async function addItem(request: APIRequestContext, base: string, qty: number) {
  const name = uniqueName(base);
  created.push(name);
  const response = await request.post(`${appUrl()}/api/items`, {
    headers: { "Content-Type": "application/json" },
    data: { name, qty },
  });
  return { name, response };
}

test("POST /api/items with qty 2 answers 201 with the item carrying qty 2", async ({ request }) => {
  const { name, response } = await addItem(request, "Milk", 2);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(Number.isInteger(body.id)).toBe(true);
  expect(body.name).toBe(name);
  expect(body.qty).toBe(2);
});

test("an item created with qty 2 is listed by GET /api/items with qty 2", async ({ request }) => {
  const { name, response } = await addItem(request, "Milk", 2);
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  const listed = (await listItems(request)).filter((item) => item.id === id);
  expect(listed).toEqual([{ id, name, qty: 2 }]);
});

test("qty 1, the smallest allowed, is accepted and stored as 1", async ({ request }) => {
  const { name, response } = await addItem(request, "Bread", 1);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(1);
  const listed = (await listItems(request)).filter((item) => item.id === body.id);
  expect(listed).toEqual([{ id: body.id, name, qty: 1 }]);
});

test("a large qty of 1000 is stored as sent, not capped or reset", async ({ request }) => {
  const { name, response } = await addItem(request, "Rice", 1000);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(1000);
  const listed = (await listItems(request)).filter((item) => item.id === body.id);
  expect(listed).toEqual([{ id: body.id, name, qty: 1000 }]);
});

test("Eggs posted with qty 3 is answered and listed with qty 3", async ({ request }) => {
  const { name, response } = await addItem(request, "Eggs", 3);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(3);
  const listed = (await listItems(request)).filter((item) => item.id === body.id);
  expect(listed).toEqual([{ id: body.id, name, qty: 3 }]);
});
