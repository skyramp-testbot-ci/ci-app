// POST /api/items keeps the name and qty it was sent; GET /api/items lists what was stored.
import { test, expect } from "@playwright/test";
import { apiBaseUrl, deleteItemsNamed, listItems, uniqueName } from "../support/shopping-list-api";

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, ...made.splice(0));
});

async function postItem(request: import("@playwright/test").APIRequestContext, name: string, qty: number) {
  made.push(name);
  return request.post(`${apiBaseUrl()}/api/items`, {
    headers: { "Content-Type": "application/json" },
    data: { name, qty },
  });
}

test("a valid POST answers 201 with the item carrying the qty sent", async ({ request }) => {
  const name = uniqueName("Milk");
  const response = await postItem(request, name, 2);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(Number.isInteger(body.id)).toBe(true);
  expect(body.name).toBe(name);
  expect(body.qty).toBe(2);
});

test("an item stored by a valid POST is listed by GET with the qty sent", async ({ request }) => {
  const name = uniqueName("Milk");
  const response = await postItem(request, name, 2);
  expect(response.status()).toBe(201);
  const { id, qty } = await response.json();
  expect.soft(qty).toBe(2);
  const listed = (await listItems(request)).find((item) => item.id === id);
  expect(listed).toEqual({ id, name, qty: 2 });
});

test("qty at the lower limit 1 is stored as 1", async ({ request }) => {
  const name = uniqueName("Bread");
  const response = await postItem(request, name, 1);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(1);
  const listed = (await listItems(request)).find((item) => item.id === body.id);
  expect(listed).toEqual({ id: body.id, name, qty: 1 });
});

test("a large whole-number qty is stored as sent, not capped or replaced", async ({ request }) => {
  const name = uniqueName("Rice");
  const response = await postItem(request, name, 1000);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect.soft(body.qty).toBe(1000);
  const listed = (await listItems(request)).find((item) => item.id === body.id);
  expect(listed).toEqual({ id: body.id, name, qty: 1000 });
});

test("the stored name is the sent name with surrounding whitespace trimmed", async ({ request }) => {
  const name = uniqueName("Eggs");
  const response = await postItem(request, `  ${name}  `, 3);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect.soft(body.name).toBe(name);
  expect.soft(body.qty).toBe(3);
  const listed = (await listItems(request)).find((item) => item.id === body.id);
  expect(listed).toEqual({ id: body.id, name, qty: 3 });
});

test("a POST adds exactly one entry with the qty sent and leaves earlier entries unchanged", async ({ request }) => {
  const before = await listItems(request);
  const name = uniqueName("Juice");
  const response = await postItem(request, name, 5);
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  const after = await listItems(request);

  const mine = after.filter((item) => item.name === name);
  expect(mine).toEqual([{ id, name, qty: 5 }]);
  // The qty this POST added to the list's sum is 5.
  expect(mine.reduce((sum, item) => sum + item.qty, 0)).toBe(5);
  for (const earlier of before) {
    const still = after.find((item) => item.id === earlier.id);
    // Other tests may remove their own items meanwhile; any earlier entry still listed is unchanged.
    if (still) expect(still).toEqual(earlier);
  }
  expect(before.some((item) => item.id === id)).toBe(false);
});
