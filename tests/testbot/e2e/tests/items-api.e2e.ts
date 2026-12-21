import { test, expect } from "@playwright/test";
import { appUrl, deleteItems, listItems, type Item } from "../support/shopping-list-api";

// Contract of POST /api/items and GET /api/items: a valid item is saved with the qty the caller sent.
const created: number[] = [];

async function addItem(
  request: import("@playwright/test").APIRequestContext,
  body: { name: string; qty: number },
): Promise<{ status: number; item: Item }> {
  const response = await request.post(`${appUrl()}/api/items`, {
    headers: { "Content-Type": "application/json" },
    data: body,
  });
  const item = (await response.json()) as Item;
  if (typeof item.id === "number") created.push(item.id);
  return { status: response.status(), item };
}

test.afterEach(async ({ request }) => {
  await deleteItems(request, created.splice(0));
});

test("POST /api/items answers 201 with the item and the qty sent", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(typeof item.id).toBe("number");
  expect(item.name).toBe("Milk");
  expect(item.qty).toBe(2);
});

test("GET /api/items lists the added item with the qty sent, beside the seeded Apple", async ({ request }) => {
  const before = await listItems(request);
  const { status, item } = await addItem(request, { name: "Bread", qty: 5 });
  expect(status).toBe(201);
  const after = await listItems(request);
  expect(before.some((entry) => entry.id === item.id)).toBe(false);
  const listed = after.filter((entry) => entry.id === item.id);
  expect(listed).toEqual([{ id: item.id, name: "Bread", qty: 5 }]);
  expect(after).toContainEqual({ id: 1, name: "Apple", qty: 3 });
});

test("the smallest qty, 1, is accepted and stored as 1", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Salt", qty: 1 });
  expect(status).toBe(201);
  expect(item.qty).toBe(1);
  const listed = (await listItems(request)).find((entry) => entry.id === item.id);
  expect(listed).toEqual({ id: item.id, name: "Salt", qty: 1 });
});

test("a large qty, 1000, is stored as sent", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Eggs", qty: 1000 });
  expect(status).toBe(201);
  expect(item.qty).toBe(1000);
  const listed = (await listItems(request)).find((entry) => entry.id === item.id);
  expect(listed).toEqual({ id: item.id, name: "Eggs", qty: 1000 });
});

test("POST qty 2 answers with qty 2 and GET lists that id with qty 2", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(item.qty).toBe(2);
  const listed = (await listItems(request)).find((entry) => entry.id === item.id);
  expect(listed?.qty).toBe(2);
});

for (const qty of [3, 7, 42, 1000]) {
  test(`qty ${qty} is answered and listed as sent`, async ({ request }) => {
    const { status, item } = await addItem(request, { name: `Item-${qty}`, qty });
    expect(status).toBe(201);
    expect(item.qty).toBe(qty);
    const listed = (await listItems(request)).find((entry) => entry.id === item.id);
    expect(listed).toEqual({ id: item.id, name: `Item-${qty}`, qty });
  });
}
