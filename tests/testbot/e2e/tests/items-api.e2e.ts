// POST /api/items stores the name and the whole-number qty it is sent, and GET /api/items reads them back.
import { test, expect } from "@playwright/test";
import { apiUrl, deleteItemsNamed, listItems, uniqueName } from "../support/shopping-list";

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

async function addItem(request: import("@playwright/test").APIRequestContext, base: string, qty: number) {
  const name = uniqueName(base);
  made.push(name);
  const response = await request.post(`${apiUrl()}/api/items`, { data: { name, qty } });
  return { name, response };
}

test("POST with qty 2 answers 201 with the created item carrying qty 2", async ({ request }) => {
  const before = await listItems(request);
  const { name, response } = await addItem(request, "Milk", 2);

  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.name).toBe(name);
  expect(Number.isInteger(body.id)).toBe(true);
  expect(before.map((i) => i.id)).not.toContain(body.id);
  expect(body.qty).toBe(2);
});

test("an item added with qty 2 is read back by GET with qty 2 and the other items unchanged", async ({ request }) => {
  const before = await listItems(request);
  const { name, response } = await addItem(request, "Milk", 2);
  expect(response.status()).toBe(201);
  const created = await response.json();
  expect(created.qty).toBe(2);

  const after = await listItems(request);
  const matches = after.filter((i) => i.id === created.id);
  expect(matches).toEqual([{ id: created.id, name, qty: 2 }]);
  expect(after).toContainEqual({ id: 1, name: "Apple", qty: 3 });
  for (const item of before) {
    const now = after.find((i) => i.id === item.id);
    if (now) expect(now).toEqual(item);
  }
});

test("the lower bound qty 1 is accepted and stored as 1", async ({ request }) => {
  const { name, response } = await addItem(request, "Bread", 1);

  expect(response.status()).toBe(201);
  const created = await response.json();
  expect(created.qty).toBe(1);
  const stored = (await listItems(request)).filter((i) => i.id === created.id);
  expect(stored).toEqual([{ id: created.id, name, qty: 1 }]);
});

test("a large whole-number qty 1000 is stored as sent", async ({ request }) => {
  const { name, response } = await addItem(request, "Rice", 1000);

  expect(response.status()).toBe(201);
  const created = await response.json();
  expect(created.qty).toBe(1000);
  const stored = (await listItems(request)).filter((i) => i.id === created.id);
  expect(stored).toEqual([{ id: created.id, name, qty: 1000 }]);
});
