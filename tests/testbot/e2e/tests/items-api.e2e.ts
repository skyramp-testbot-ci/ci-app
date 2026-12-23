import { expect, test } from "@playwright/test";
import { addItem, deleteItemsNamed, listItems, uniqueName } from "../support/shopping-list";

const PREFIX = "testbot-items-api-";

test.afterEach(({ request }) => deleteItemsNamed(request, PREFIX));

test("adding an item answers with the quantity it was sent", async ({ request }) => {
  const ids: number[] = [];
  for (const qty of [2, 7]) {
    const name = uniqueName(PREFIX);
    const response = await addItem(request, name, qty);
    expect(response.status(), `status for qty ${qty}`).toBe(201);
    const item = await response.json();
    expect(Number.isInteger(item.id), `id ${item.id} is an integer`).toBe(true);
    expect(item.name).toBe(name);
    expect.soft(item.qty, `qty answered for qty ${qty}`).toBe(qty);
    ids.push(item.id);
  }
  expect(ids[1], "each item gets a new id").not.toBe(ids[0]);
});

test("the list holds an added item with the quantity it was sent", async ({ request }) => {
  const name = uniqueName(PREFIX);
  const response = await addItem(request, name, 4);
  expect(response.status()).toBe(201);
  const { id } = await response.json();

  const listed = (await listItems(request)).filter((item) => item.id === id);
  expect(listed).toEqual([{ id, name, qty: 4 }]);
});

test("a quantity of 1 is accepted and stored as 1", async ({ request }) => {
  const name = uniqueName(PREFIX);
  const response = await addItem(request, name, 1);
  expect(response.status()).toBe(201);
  const item = await response.json();
  expect(item.qty).toBe(1);

  const listed = (await listItems(request)).filter(({ id }) => id === item.id);
  expect(listed).toEqual([{ id: item.id, name, qty: 1 }]);
});

test("adding an item leaves the items already listed as they were", async ({ request }) => {
  const earlierName = uniqueName(PREFIX);
  expect((await addItem(request, earlierName, 1)).status()).toBe(201);
  const before = await listItems(request);
  expect(before.filter((item) => item.name === earlierName)).toHaveLength(1);

  const name = uniqueName(PREFIX);
  const response = await addItem(request, name, 1);
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  expect(before.map((item) => item.id)).not.toContain(id);

  const after = await listItems(request);
  expect(after).toEqual(expect.arrayContaining(before));
  expect(after.filter((item) => item.id === id).map((item) => item.name)).toEqual([name]);
});

test("each listed item keeps its own quantity", async ({ request }) => {
  const added: { id: number; name: string; qty: number }[] = [];
  for (const qty of [3, 250]) {
    const name = uniqueName(PREFIX);
    const response = await addItem(request, name, qty);
    expect(response.status(), `status for qty ${qty}`).toBe(201);
    added.push({ id: (await response.json()).id, name, qty });
  }

  const list = await listItems(request);
  for (const item of added) {
    expect.soft(list.filter(({ id }) => id === item.id), `listed item sent with qty ${item.qty}`).toEqual([item]);
  }
});
