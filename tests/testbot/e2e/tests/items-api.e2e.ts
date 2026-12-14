// POST /api/items keeps the quantity the caller sends (R1).
import { test, expect } from "@playwright/test";
import { apiBaseUrl, deleteItemsNamed, listItems, uniqueName } from "../support/items";

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

async function addItem(request: import("@playwright/test").APIRequestContext, base: string, qty: number) {
  const name = uniqueName(base);
  created.push(name);
  const response = await request.post(`${apiBaseUrl()}/api/items`, { data: { name, qty } });
  return { name, response };
}

test("a valid POST with qty 2 answers 201 with the quantity sent", async ({ request }) => {
  const { name, response } = await addItem(request, "Milk", 2);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(typeof body.id).toBe("number");
  expect(body.name).toBe(name);
  expect(body.qty).toBe(2);
});

test("the stored item keeps qty 7 when listed later", async ({ request }) => {
  const { name, response } = await addItem(request, "Bread", 7);
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  const stored = (await listItems(request)).find((item) => item.id === id);
  expect(stored).toEqual({ id, name, qty: 7 });
});

test("qty 1, the lower boundary, is accepted and stored as 1", async ({ request }) => {
  const { name, response } = await addItem(request, "Egg", 1);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(1);
  const stored = (await listItems(request)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name, qty: 1 });
});

test("a large whole quantity, 1000, is stored as sent", async ({ request }) => {
  const { name, response } = await addItem(request, "Rice", 1000);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(1000);
  const stored = (await listItems(request)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name, qty: 1000 });
});

test("adding Milk with qty 2 answers qty 2 and lists it with qty 2", async ({ request }) => {
  const { name, response } = await addItem(request, "Milk", 2);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect.soft(body.qty).toBe(2);
  const stored = (await listItems(request)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name, qty: 2 });
});
