import { expect, test, type Item } from "../support/items-fixtures";

test("adding an item with quantity 2 returns it with the name and quantity sent", async ({ itemsApi, uniqueName }) => {
  const name = uniqueName("Milk");

  const response = await itemsApi.add({ name, qty: 2 });

  expect(response.status()).toBe(201);
  const item: Item = await response.json();
  expect(Number.isInteger(item.id), `id ${item.id} is an integer`).toBe(true);
  expect(item.name).toBe(name);
  expect(item.qty).toBe(2);
});

test("adding an item with quantity 1, the lowest allowed, keeps quantity 1", async ({ itemsApi, uniqueName }) => {
  const name = uniqueName("Bread");

  const response = await itemsApi.add({ name, qty: 1 });

  expect(response.status()).toBe(201);
  const item: Item = await response.json();
  expect(item).toMatchObject({ name, qty: 1 });

  const listed: Item[] = await (await itemsApi.list()).json();
  expect(listed.filter(({ id }) => id === item.id)).toEqual([{ id: item.id, name, qty: 1 }]);
});

test("the list shows an added item once, with the name and quantity it was added with", async ({ itemsApi, uniqueName }) => {
  const name = uniqueName("Eggs");
  const added = await itemsApi.add({ name, qty: 4 });
  expect(added.status()).toBe(201);
  const { id }: Item = await added.json();

  const response = await itemsApi.list();

  expect(response.status()).toBe(200);
  const listed: Item[] = await response.json();
  expect(listed.filter((item) => item.id === id)).toEqual([{ id, name, qty: 4 }]);
});

test("two items added with different quantities each keep their own", async ({ itemsApi, uniqueName }) => {
  const nameA = uniqueName("Rice");
  const nameB = uniqueName("Beans");

  const responseA = await itemsApi.add({ name: nameA, qty: 2 });
  const responseB = await itemsApi.add({ name: nameB, qty: 7 });

  expect(responseA.status()).toBe(201);
  expect(responseB.status()).toBe(201);
  const itemA: Item = await responseA.json();
  const itemB: Item = await responseB.json();
  expect.soft(itemA).toMatchObject({ name: nameA, qty: 2 });
  expect.soft(itemB).toMatchObject({ name: nameB, qty: 7 });

  const listed: Item[] = await (await itemsApi.list()).json();
  expect.soft(listed.filter(({ id }) => id === itemA.id)).toEqual([{ id: itemA.id, name: nameA, qty: 2 }]);
  expect.soft(listed.filter(({ id }) => id === itemB.id)).toEqual([{ id: itemB.id, name: nameB, qty: 7 }]);
});
