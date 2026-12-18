// POST /api/items: what an added item is answered with and stored as.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { appUrl, listItems, removeItems, uniqueName, type Item } from "../support/shopping-list";

const created: number[] = [];

test.afterEach(async ({ request }) => {
  await removeItems(request, { ids: created.splice(0) });
});

async function addItem(request: APIRequestContext, data: Record<string, unknown>): Promise<Item> {
  const response = await request.post(`${appUrl()}/api/items`, { data });
  expect(response.status()).toBe(201);
  const item: Item = await response.json();
  created.push(item.id);
  return item;
}

async function storedItem(request: APIRequestContext, id: number): Promise<Item | undefined> {
  return (await listItems(request)).find((item) => item.id === id);
}

test("an item added with qty 2 is answered and stored with qty 2", async ({ request }) => {
  const name = uniqueName("Milk");
  const item = await addItem(request, { name, qty: 2 });
  expect.soft(item.name).toBe(name);
  expect.soft(item.qty).toBe(2);
  const stored = await storedItem(request, item.id);
  expect(stored).toEqual({ id: item.id, name, qty: 2 });
});

test("an item added with the lowest allowed qty 1 is stored with qty 1", async ({ request }) => {
  const name = uniqueName("Bread");
  const item = await addItem(request, { name, qty: 1 });
  expect.soft(item.qty).toBe(1);
  const stored = await storedItem(request, item.id);
  expect(stored).toEqual({ id: item.id, name, qty: 1 });
});

test("a large whole qty of 1000 is kept as sent", async ({ request }) => {
  const name = uniqueName("Rice");
  const item = await addItem(request, { name, qty: 1000 });
  expect.soft(item.qty).toBe(1000);
  const stored = await storedItem(request, item.id);
  expect(stored).toEqual({ id: item.id, name, qty: 1000 });
});

test("the qty sent is kept rather than replaced by 1", async ({ request }) => {
  for (const qty of [2, 5]) {
    const name = uniqueName(`Q${qty}`);
    const item = await addItem(request, { name, qty });
    expect.soft(item.qty, `response qty for qty ${qty}`).toBe(qty);
    const stored = await storedItem(request, item.id);
    expect.soft(stored?.qty, `stored qty for qty ${qty}`).toBe(qty);
  }
});

test("a name sent with surrounding spaces is stored trimmed", async ({ request }) => {
  const name = uniqueName("Milk");
  const item = await addItem(request, { name: `  ${name}  `, qty: 1 });
  expect.soft(item.name).toBe(name);
  const stored = await storedItem(request, item.id);
  expect(stored?.name).toBe(name);
});
