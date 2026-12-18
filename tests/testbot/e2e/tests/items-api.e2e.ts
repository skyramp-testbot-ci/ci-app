// POST /api/items keeps the posted qty, and its validation is unchanged.
import { test, expect } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName, VALIDATION_ERROR } from "../support/items-api";

const created: string[] = [];

function name(label: string): string {
  const n = uniqueName(label);
  created.push(n);
  return n;
}

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

test("a new item posted with qty 2 is created and listed with qty 2", async ({ request }) => {
  const milk = name("Milk");
  const response = await request.post(`${appUrl()}/api/items`, { data: { name: milk, qty: 2 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(typeof body.id).toBe("number");
  expect(body.name).toBe(milk);
  expect.soft(body.qty).toBe(2);

  const listed = (await listItems(request)).filter((i) => i.id === body.id);
  expect(listed).toHaveLength(1);
  expect(listed[0].name).toBe(milk);
  expect(listed[0].qty).toBe(2);
});

test("the list returns a created item with the qty it was posted with", async ({ request }) => {
  const bread = name("Bread");
  expect((await listItems(request)).filter((i) => i.name === bread)).toHaveLength(0);
  const response = await request.post(`${appUrl()}/api/items`, { data: { name: bread, qty: 5 } });
  expect(response.status()).toBe(201);
  const { id } = await response.json();

  const list = await request.get(`${appUrl()}/api/items`);
  expect(list.status()).toBe(200);
  const items: { id: number; name: string; qty: number }[] = await list.json();
  // Exactly one entry was added for this name, and it is the one POST returned.
  expect(items.filter((i) => i.name === bread)).toEqual([{ id, name: bread, qty: 5 }]);
});

test("qty 1, its lower limit, is accepted and stored as 1", async ({ request }) => {
  const egg = name("Egg");
  const response = await request.post(`${appUrl()}/api/items`, { data: { name: egg, qty: 1 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(1);
  expect((await listItems(request)).filter((i) => i.id === body.id)).toEqual([{ id: body.id, name: egg, qty: 1 }]);
});

test("a large qty of 1000 is kept as sent", async ({ request }) => {
  const rice = name("Rice");
  const response = await request.post(`${appUrl()}/api/items`, { data: { name: rice, qty: 1000 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect.soft(body.qty).toBe(1000);
  expect((await listItems(request)).filter((i) => i.id === body.id)).toEqual([{ id: body.id, name: rice, qty: 1000 }]);
});

test("the name is stored trimmed with its qty under a new id", async ({ request }) => {
  const tea = name("Tea");
  const maxIdBefore = Math.max(0, ...(await listItems(request)).map((i) => i.id));
  const response = await request.post(`${appUrl()}/api/items`, { data: { name: `  ${tea}  `, qty: 3 } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.name).toBe(tea);
  expect.soft(body.qty).toBe(3);
  expect(body.id).toBeGreaterThan(maxIdBefore);
});

test("qty 0 is refused with 400 and nothing is stored", async ({ request }) => {
  const milk = name("Milk-zero");
  const response = await request.post(`${appUrl()}/api/items`, { data: { name: milk, qty: 0 } });
  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: VALIDATION_ERROR });
  expect((await listItems(request)).filter((i) => i.name === milk)).toHaveLength(0);
});
