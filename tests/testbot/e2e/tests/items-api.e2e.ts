import { expect, test, type Item, type Items } from "./items-fixture";

/** The listed entries with this id: a correct list has exactly one. */
async function listedWithId(items: Items, id: number): Promise<Item[]> {
  const response = await items.get();
  expect(response.status()).toBe(200);
  const listed: Item[] = await response.json();
  return listed.filter((item) => item.id === id);
}

test("an added item is listed once, beside the items already there", async ({ items }) => {
  const apple = { id: 1, name: "Apple", qty: 3 };
  expect(await listedWithId(items, apple.id)).toEqual([apple]);

  const name = items.uniqueName("Bread");
  const response = await items.post({ name, qty: 1 });
  expect(response.status()).toBe(201);
  const added: Item = await response.json();

  expect(await listedWithId(items, added.id)).toEqual([expect.objectContaining({ id: added.id, name })]);
  expect(await listedWithId(items, apple.id)).toEqual([apple]);
});

test("adding an item answers 201 with its id, name and the quantity sent", async ({ items }) => {
  const name = items.uniqueName("Milk");
  const response = await items.post({ name, qty: 2 });

  expect(response.status()).toBe(201);
  const added: Item = await response.json();
  expect(Number.isInteger(added.id), `id ${added.id} is a whole number`).toBe(true);
  expect(added).toEqual({ id: added.id, name, qty: 2 });
});

test("each added item is listed with the quantity its own request sent", async ({ items }) => {
  const milkName = items.uniqueName("Milk");
  const eggsName = items.uniqueName("Eggs");
  const milk: Item = await (await items.post({ name: milkName, qty: 2 })).json();
  const eggs: Item = await (await items.post({ name: eggsName, qty: 7 })).json();

  // Soft, so a wrong quantity on one does not hide the other's.
  expect.soft(await listedWithId(items, milk.id)).toEqual([{ id: milk.id, name: milkName, qty: 2 }]);
  expect.soft(await listedWithId(items, eggs.id)).toEqual([{ id: eggs.id, name: eggsName, qty: 7 }]);
});

test("a quantity of 1, the smallest allowed, is accepted and kept", async ({ items }) => {
  const name = items.uniqueName("Salt");
  const response = await items.post({ name, qty: 1 });

  expect(response.status()).toBe(201);
  const added: Item = await response.json();
  expect(added.qty).toBe(1);
  expect(await listedWithId(items, added.id)).toEqual([{ id: added.id, name, qty: 1 }]);
});

test("one item's quantity is the same in the answer and in the list", async ({ items }) => {
  const name = items.uniqueName("Rice");
  const response = await items.post({ name, qty: 5 });

  expect(response.status()).toBe(201);
  const added: Item = await response.json();
  // Soft, so a wrong answer does not hide what was stored.
  expect.soft(added.qty).toBe(5);
  expect(await listedWithId(items, added.id)).toEqual([{ id: added.id, name, qty: 5 }]);
});
