import { expect, test } from "../support/fixtures";
import type { Item } from "../support/items-api";

test("POST /api/items stores each item with the quantity sent", async ({ itemsApi, uniqueName }) => {
  const milk = { name: uniqueName("Milk"), qty: 2 };
  const bread = { name: uniqueName("Bread"), qty: 5 };

  const milkResponse = await itemsApi.add(milk);
  const breadResponse = await itemsApi.add(bread);
  expect(milkResponse.status()).toBe(201);
  expect(breadResponse.status()).toBe(201);

  const addedMilk: Item = await milkResponse.json();
  const addedBread: Item = await breadResponse.json();
  expect.soft(addedMilk).toEqual({ id: expect.any(Number), ...milk });
  expect.soft(addedBread).toEqual({ id: expect.any(Number), ...bread });
  expect(addedBread.id).not.toBe(addedMilk.id);

  const listed: Item[] = await (await itemsApi.list()).json();
  expect.soft(listed.filter((item) => item.id === addedMilk.id)).toEqual([{ id: addedMilk.id, ...milk }]);
  expect.soft(listed.filter((item) => item.id === addedBread.id)).toEqual([{ id: addedBread.id, ...bread }]);
});

test("POST /api/items accepts a quantity of exactly 1", async ({ itemsApi, uniqueName }) => {
  const eggs = { name: uniqueName("Eggs"), qty: 1 };

  const response = await itemsApi.add(eggs);
  expect(response.status()).toBe(201);
  const added: Item = await response.json();
  expect(added).toEqual({ id: expect.any(Number), ...eggs });

  const listed: Item[] = await (await itemsApi.list()).json();
  expect(listed.filter((item) => item.id === added.id)).toEqual([{ id: added.id, ...eggs }]);
});

test("GET /api/items keeps the earlier items unchanged and lists a new one once", async ({ itemsApi, uniqueName }) => {
  // An item of this test's own, so there is always an earlier item to compare.
  expect((await itemsApi.add({ name: uniqueName("Flour"), qty: 1 })).status()).toBe(201);
  const before: Item[] = await (await itemsApi.list()).json();
  expect(before.length).toBeGreaterThan(0);

  const rice = { name: uniqueName("Rice"), qty: 1 };
  const response = await itemsApi.add(rice);
  expect(response.status()).toBe(201);
  const { id }: Item = await response.json();

  const listResponse = await itemsApi.list();
  expect(listResponse.status()).toBe(200);
  const after: Item[] = await listResponse.json();
  expect(after.filter((item) => item.id !== id)).toEqual(before);
  expect(after.filter((item) => item.id === id)).toEqual([{ id, ...rice }]);
});

test("POST /api/items keeps a large quantity", async ({ itemsApi, uniqueName }) => {
  const nails = { name: uniqueName("Nails"), qty: 250 };

  const response = await itemsApi.add(nails);
  expect(response.status()).toBe(201);
  const added: Item = await response.json();
  expect.soft(added).toEqual({ id: expect.any(Number), ...nails });

  const listed: Item[] = await (await itemsApi.list()).json();
  expect.soft(listed.filter((item) => item.id === added.id)).toEqual([{ id: added.id, ...nails }]);
});
