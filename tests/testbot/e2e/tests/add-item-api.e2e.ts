// POST /api/items stores and answers with the quantity it was sent, and GET /api/items lists it.
import { test, expect } from "@playwright/test";
import { deleteItemsNamed, itemsUrl, listItems, uniqueName, type Item } from "../support/items";

let names: string[] = [];

function newName(label: string): string {
  const name = uniqueName(label, "api");
  names.push(name);
  return name;
}

test.beforeEach(() => {
  names = [];
});

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, names);
});

test("adding items answers with the quantity each was sent with", async ({ request }) => {
  const idsBefore = (await listItems(request)).map((item) => item.id);
  const milk = { name: newName("Milk"), qty: 2 };
  const bread = { name: newName("Bread"), qty: 5 };

  const milkResponse = await request.post(itemsUrl(), { data: milk });
  expect(milkResponse.status()).toBe(201);
  const addedMilk: Item = await milkResponse.json();
  const breadResponse = await request.post(itemsUrl(), { data: bread });
  expect(breadResponse.status()).toBe(201);
  const addedBread: Item = await breadResponse.json();

  for (const added of [addedMilk, addedBread]) {
    expect.soft(Number.isInteger(added.id), `id ${added.id} is an integer`).toBe(true);
    expect.soft(idsBefore, "the id is new").not.toContain(added.id);
  }
  expect.soft(addedBread.id, "the two ids differ").not.toBe(addedMilk.id);
  expect.soft(addedMilk.name).toBe(milk.name);
  expect.soft(addedBread.name).toBe(bread.name);
  expect.soft(addedMilk.qty, "qty of the item sent with 2").toBe(2);
  expect.soft(addedBread.qty, "qty of the item sent with 5").toBe(5);
});

test("a quantity of exactly 1 is accepted", async ({ request }) => {
  const salt = { name: newName("Salt"), qty: 1 };

  const response = await request.post(itemsUrl(), { data: salt });
  expect(response.status()).toBe(201);
  const added: Item = await response.json();
  expect(added).toMatchObject(salt);

  const listed = (await listItems(request)).filter((item) => item.id === added.id);
  expect(listed).toEqual([{ id: added.id, ...salt }]);
});

test("the list holds an added item with the quantity sent and keeps the items already there", async ({ request }) => {
  // An item of this test's own, so there is always one that was already listed. Its quantity is the lowest allowed.
  const earlier = await request.post(itemsUrl(), { data: { name: newName("Flour"), qty: 1 } });
  expect(earlier.status()).toBe(201);
  const before = await listItems(request);
  expect(before.map((item) => item.id)).toContain((await earlier.json()).id);

  const eggs = { name: newName("Eggs"), qty: 3 };
  const response = await request.post(itemsUrl(), { data: eggs });
  expect(response.status()).toBe(201);
  const { id }: Item = await response.json();

  const listResponse = await request.get(itemsUrl());
  expect(listResponse.status()).toBe(200);
  const after: Item[] = await listResponse.json();
  expect.soft(after, "every item listed before is unchanged").toEqual(expect.arrayContaining(before));
  expect.soft(before.map((item) => item.id), "the id is new").not.toContain(id);
  expect.soft(after.filter((item) => item.id === id), "the added item, once").toEqual([{ id, ...eggs }]);
});

test("the quantity an item is added with is the one stored", async ({ request }) => {
  const rice = { name: newName("Rice"), qty: 7 };

  const response = await request.post(itemsUrl(), { data: rice });
  expect(response.status()).toBe(201);
  const added: Item = await response.json();
  expect.soft(added.qty, "qty in the answer").toBe(7);

  const listed = (await listItems(request)).filter((item) => item.id === added.id);
  expect(listed, "the stored item").toEqual([{ id: added.id, ...rice }]);
});
