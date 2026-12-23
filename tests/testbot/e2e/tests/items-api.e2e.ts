import { expect, listItems, postItem, test } from "../support/shopping-list";

test.use({ itemPrefix: "Milk items-api" });

test.describe("POST /api/items", () => {
  for (const qty of [2, 5]) {
    test(`stores and returns a quantity of ${qty}`, async ({ request, itemName }) => {
      const response = await postItem(request, { name: itemName, qty });
      expect(response.status()).toBe(201);
      const created = await response.json();
      expect.soft(created, "the item returned").toEqual({ id: expect.any(Number), name: itemName, qty });

      const listed = (await listItems(request)).filter((item) => item.id === created.id);
      expect(listed, "the item listed").toEqual([{ id: created.id, name: itemName, qty }]);
    });
  }

  test("accepts and keeps the smallest quantity, 1", async ({ request, itemName }) => {
    const response = await postItem(request, { name: itemName, qty: 1 });
    expect(response.status()).toBe(201);
    const created = await response.json();
    expect(created, "the item returned").toEqual({ id: expect.any(Number), name: itemName, qty: 1 });

    const listed = (await listItems(request)).filter((item) => item.id === created.id);
    expect(listed, "the item listed").toEqual([{ id: created.id, name: itemName, qty: 1 }]);
  });
});

test("GET /api/items lists a new item once and keeps the earlier items as they were", async ({ request, itemName }) => {
  const before = await listItems(request);

  const response = await postItem(request, { name: itemName, qty: 1 });
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  expect(before.map((item) => item.id)).not.toContain(id);

  const after = await listItems(request);
  expect(after.filter((item) => item.id === id).map((item) => item.name)).toEqual([itemName]);
  expect(after.filter((item) => item.id !== id)).toEqual(before);
});
