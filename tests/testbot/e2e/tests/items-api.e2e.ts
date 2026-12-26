import { expect, test } from "@playwright/test";
import { deleteItemsNamed, listItems, postItem, uniqueName } from "../support/items";

let names: string[] = [];

/** A unique name whose item is deleted when the test ends. */
function newName(label: string): string {
  const name = uniqueName(label);
  names.push(name);
  return name;
}

test.beforeEach(() => {
  names = [];
});

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, names);
});

test("an item added with quantity 2 is saved with quantity 2, and the other items stay as they were", async ({ request }) => {
  const before = await listItems(request);
  const name = newName("Milk");

  const response = await postItem(request, { name, qty: 2 });
  expect(response.status()).toBe(201);
  const added = await response.json();
  expect(Number.isInteger(added.id), `id ${added.id} is an integer`).toBe(true);
  expect.soft(added, "the answer to POST").toEqual({ id: added.id, name, qty: 2 });

  const after = await listItems(request);
  expect.soft(after.filter((item) => item.id === added.id), "the item in the list").toEqual([{ id: added.id, name, qty: 2 }]);
  expect.soft(after.filter((item) => item.id !== added.id), "the items listed before").toEqual(before);
});

test("an item added with the smallest quantity, 1, is saved with quantity 1", async ({ request }) => {
  const name = newName("Bread");

  const response = await postItem(request, { name, qty: 1 });
  expect(response.status()).toBe(201);
  const added = await response.json();
  expect(added).toEqual({ id: added.id, name, qty: 1 });

  const listed = (await listItems(request)).filter((item) => item.id === added.id);
  expect(listed).toEqual([{ id: added.id, name, qty: 1 }]);
});

test("two items added with quantities 5 and 12 each keep their own quantity", async ({ request }) => {
  const rice = newName("Rice");
  const eggs = newName("Eggs");

  const first = await postItem(request, { name: rice, qty: 5 });
  expect(first.status()).toBe(201);
  const firstItem = await first.json();
  const second = await postItem(request, { name: eggs, qty: 12 });
  expect(second.status()).toBe(201);
  const secondItem = await second.json();
  expect.soft(firstItem, "the answer to the first POST").toEqual({ id: firstItem.id, name: rice, qty: 5 });
  expect.soft(secondItem, "the answer to the second POST").toEqual({ id: secondItem.id, name: eggs, qty: 12 });

  const listed = await listItems(request);
  expect.soft(listed.filter((item) => item.id === firstItem.id), "the first item in the list").toEqual([{ id: firstItem.id, name: rice, qty: 5 }]);
  expect.soft(listed.filter((item) => item.id === secondItem.id), "the second item in the list").toEqual([{ id: secondItem.id, name: eggs, qty: 12 }]);
});
