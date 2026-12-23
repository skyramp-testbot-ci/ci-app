import { expect } from "@skyramp/skyramp";
import { test, type Item } from "../support/shopping-list";

test("POST /api/items adds exactly one item, with the name sent and a new id", async ({ api }) => {
  const name = api.uniqueName("Testbot API Bread");
  const before: Item[] = await (await api.list()).json();

  const response = await api.add(name, 1);
  expect(response.status()).toBe(201);
  const created: Item = await response.json();
  expect(created.name).toBe(name);
  expect(Number.isInteger(created.id), `id ${created.id} is an integer`).toBe(true);
  expect(before.map(({ id }) => id)).not.toContain(created.id);

  const after: Item[] = await (await api.list()).json();
  expect(after.filter(({ id }) => id === created.id)).toHaveLength(1);
  expect(after.filter((item) => item.name === name)).toHaveLength(1);
  const earlierIds = new Set(before.map(({ id }) => id));
  expect(after.filter(({ id }) => earlierIds.has(id))).toEqual(before);
});

test("POST /api/items answers with the quantity sent", async ({ api }) => {
  for (const { label, qty } of [
    { label: "Testbot API Milk", qty: 2 },
    { label: "Testbot API Eggs", qty: 7 },
  ]) {
    const response = await api.add(api.uniqueName(label), qty);
    expect.soft(response.status(), `status for qty ${qty}`).toBe(201);
    expect.soft((await response.json()).qty, `created item's qty, sent ${qty}`).toBe(qty);
  }
});

test("POST /api/items accepts and keeps the smallest quantity, 1", async ({ api }) => {
  const response = await api.add(api.uniqueName("Testbot API Butter"), 1);
  expect(response.status()).toBe(201);
  const created: Item = await response.json();
  expect(created.qty).toBe(1);

  const items: Item[] = await (await api.list()).json();
  expect(items.find(({ id }) => id === created.id)?.qty).toBe(1);
});

test("GET /api/items lists an added item with the quantity it was added with", async ({ api }) => {
  const name = api.uniqueName("Testbot API Rice");
  const { id }: Item = await (await api.add(name, 3)).json();

  const response = await api.list();
  expect(response.status()).toBe(200);
  const items: Item[] = await response.json();
  expect(items.filter((item) => item.id === id)).toEqual([{ id, name, qty: 3 }]);
});

test("a posted quantity is the same in the created item and in the list", async ({ api }) => {
  const response = await api.add(api.uniqueName("Testbot API Pasta"), 5);
  expect(response.status()).toBe(201);
  const created: Item = await response.json();
  const items: Item[] = await (await api.list()).json();

  expect.soft(created.qty, "created item's qty").toBe(5);
  expect.soft(items.find(({ id }) => id === created.id)?.qty, "listed item's qty").toBe(5);
});
