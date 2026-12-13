import { test, expect, type APIRequestContext } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName, type Item } from "../support/shopping-list";

// POST /api/items must save the name and the quantity the caller sent (README: `qty` is a whole number of at least 1).

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

async function addItem(request: APIRequestContext, name: string, qty: number) {
  created.push(name);
  return request.post(`${appUrl()}/api/items`, {
    headers: { "Content-Type": "application/json" },
    data: { name, qty },
  });
}

async function listedItem(request: APIRequestContext, id: number): Promise<Item | undefined> {
  return (await listItems(request)).find((item) => item.id === id);
}

test("adding an item with qty 2 returns it and lists it with qty 2", async ({ request }) => {
  const name = uniqueName("Milk");
  const response = await addItem(request, name, 2);

  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(typeof body.id).toBe("number");
  expect.soft(body.name).toBe(name);
  expect.soft(body.qty).toBe(2);

  expect(await listedItem(request, body.id)).toEqual({ id: body.id, name, qty: 2 });
});

test("an item added with qty 12 is read back from the list with qty 12", async ({ request }) => {
  const name = uniqueName("Eggs");
  const response = await addItem(request, name, 12);
  expect(response.status()).toBe(201);
  const { id } = await response.json();

  const items = await listItems(request);
  expect(items.find((item) => item.id === id)).toEqual({ id, name, qty: 12 });
  expect(items.find((item) => item.id === 1)).toEqual({ id: 1, name: "Apple", qty: 3 });
});

test("an item added with the lowest qty, 1, is saved with qty 1", async ({ request }) => {
  const name = uniqueName("Bread");
  const response = await addItem(request, name, 1);

  expect(response.status()).toBe(201);
  const body = await response.json();
  expect.soft(body.qty).toBe(1);
  expect(await listedItem(request, body.id)).toEqual({ id: body.id, name, qty: 1 });
});

test("an item added with a large qty, 1000000, is saved with that qty", async ({ request }) => {
  const name = uniqueName("Rice");
  const response = await addItem(request, name, 1000000);

  expect(response.status()).toBe(201);
  const body = await response.json();
  expect.soft(body.qty).toBe(1000000);
  expect(await listedItem(request, body.id)).toEqual({ id: body.id, name, qty: 1000000 });
});
