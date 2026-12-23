import { expect, test, type APIRequestContext } from "@playwright/test";
import { itemsUrl, removeItemsNamed, uniqueName, type Item } from "../support/shopping-list-items";

let names: string[] = [];

function newName(product: string): string {
  const name = uniqueName(product);
  names.push(name);
  return name;
}

async function addItem(request: APIRequestContext, name: string, qty: number): Promise<Item> {
  const response = await request.post(itemsUrl(), { data: { name, qty } });
  expect(response.status()).toBe(201);
  return response.json();
}

async function listedWithId(request: APIRequestContext, id: number): Promise<Item[]> {
  const response = await request.get(itemsUrl());
  expect(response.status()).toBe(200);
  const items: Item[] = await response.json();
  return items.filter((item) => item.id === id);
}

test.afterEach(async ({ request }) => {
  await removeItemsNamed(request, names);
  names = [];
});

test("POST /api/items answers with the created item and the quantity sent", async ({ request }) => {
  const name = newName("Milk");
  const created = await addItem(request, name, 2);
  expect(created).toMatchObject({ id: expect.any(Number), name, qty: 2 });
});

test("GET /api/items lists an added item once, with the quantity sent", async ({ request }) => {
  const name = newName("Eggs");
  const { id } = await addItem(request, name, 5);
  expect(await listedWithId(request, id)).toEqual([expect.objectContaining({ id, name, qty: 5 })]);
});

test("the lowest allowed quantity, 1, is accepted and saved", async ({ request }) => {
  const name = newName("Bread");
  const created = await addItem(request, name, 1);
  expect(created).toMatchObject({ id: expect.any(Number), name, qty: 1 });
  expect(await listedWithId(request, created.id)).toEqual([expect.objectContaining({ id: created.id, name, qty: 1 })]);
});

test("two added items each keep their own quantity in the list", async ({ request }) => {
  const riceName = newName("Rice");
  const beansName = newName("Beans");
  const rice = await addItem(request, riceName, 3);
  const beans = await addItem(request, beansName, 100);
  expect(beans.id).not.toBe(rice.id);
  expect
    .soft(await listedWithId(request, rice.id))
    .toEqual([expect.objectContaining({ id: rice.id, name: riceName, qty: 3 })]);
  expect
    .soft(await listedWithId(request, beans.id))
    .toEqual([expect.objectContaining({ id: beans.id, name: beansName, qty: 100 })]);
});
