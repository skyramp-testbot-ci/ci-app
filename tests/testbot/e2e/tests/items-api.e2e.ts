import { expect, test as base } from "@playwright/test";
import { type Item, ItemsApi, uniqueName } from "../support/items-api";

/** Adds an item, checks it was created, and removes it when the test ends. */
type AddItem = (item: { name: string; qty: number }) => Promise<Item>;

const test = base.extend<{ api: ItemsApi; addItem: AddItem }>({
  api: async ({ request }, use) => {
    await use(new ItemsApi(request));
  },
  addItem: async ({ api }, use) => {
    const added: number[] = [];
    await use(async (item) => {
      const response = await api.add(item);
      expect(response.status()).toBe(201);
      const created: Item = await response.json();
      added.push(created.id);
      return created;
    });
    for (const id of added) await api.remove(id);
  },
});

/** The entries GET /api/items lists under an id. */
async function listed(api: ItemsApi, id: number) {
  const response = await api.list();
  expect(response.status()).toBe(200);
  const items: Item[] = await response.json();
  return items.filter((item) => item.id === id);
}

test("GET /api/items lists an added item with the name and quantity it was added with", async ({ api, addItem }) => {
  const name = uniqueName("API rice");
  const { id } = await addItem({ name, qty: 4 });

  expect(await listed(api, id)).toEqual([{ id, name, qty: 4 }]);
});

test("POST /api/items answers with the item as sent", async ({ addItem }) => {
  const created = await addItem({ name: "Milk", qty: 2 });

  expect(Number.isInteger(created.id), `id ${created.id} is a whole number`).toBe(true);
  expect(created).toEqual({ id: created.id, name: "Milk", qty: 2 });
});

test("POST /api/items accepts and keeps the smallest quantity, 1", async ({ api, addItem }) => {
  const name = uniqueName("API salt");
  const created = await addItem({ name, qty: 1 });

  expect(created).toEqual({ id: created.id, name, qty: 1 });
  expect(await listed(api, created.id)).toEqual([{ id: created.id, name, qty: 1 }]);
});

test("items added with different quantities each keep their own", async ({ api, addItem }) => {
  const firstName = uniqueName("API eggs");
  const secondName = uniqueName("API pears");
  const first = await addItem({ name: firstName, qty: 2 });
  const second = await addItem({ name: secondName, qty: 7 });

  expect.soft(first, "answer to the first add").toEqual({ id: first.id, name: firstName, qty: 2 });
  expect.soft(second, "answer to the second add").toEqual({ id: second.id, name: secondName, qty: 7 });
  expect.soft(await listed(api, first.id), "first item in the list").toEqual([{ id: first.id, name: firstName, qty: 2 }]);
  expect.soft(await listed(api, second.id), "second item in the list").toEqual([{ id: second.id, name: secondName, qty: 7 }]);
});
