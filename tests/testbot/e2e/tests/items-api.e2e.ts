// Contract tests for POST /api/items: the quantity sent is the quantity stored and listed.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { type Item, requireUrl, listItems, deleteItems } from "../support/shopping-list";

const baseUrl = requireUrl("SKYRAMP_TEST_BASE_URL");

let created: number[] = [];

test.afterEach(async ({ request }) => {
  await deleteItems(request, baseUrl, created);
  created = [];
});

async function addItem(request: APIRequestContext, data: { name: string; qty: number }) {
  const response = await request.post(`${baseUrl}/api/items`, { data });
  const body = (await response.json()) as Item;
  if (typeof body.id === "number") created.push(body.id);
  return { status: response.status(), body };
}

test("POST /api/items answers 201 with the item and the quantity sent, and lists it with that quantity", async ({ request }) => {
  const { status, body } = await addItem(request, { name: "Milk", qty: 2 });

  expect(status).toBe(201);
  expect(typeof body.id).toBe("number");
  expect.soft(body.name).toBe("Milk");
  expect.soft(body.qty).toBe(2);

  const listed = (await listItems(request, baseUrl)).filter((item) => item.id === body.id);
  expect(listed).toEqual([{ id: body.id, name: "Milk", qty: 2 }]);
});

test("an item added is listed afterwards with the quantity sent and earlier items are unchanged", async ({ request }) => {
  const before = await listItems(request, baseUrl);

  const { status, body } = await addItem(request, { name: "Bread", qty: 5 });
  expect(status).toBe(201);

  const after = await listItems(request, baseUrl);
  const listed = after.filter((item) => item.id === body.id);
  expect.soft(listed).toEqual([{ id: body.id, name: "Bread", qty: 5 }]);
  expect.soft(before.some((item) => item.id === body.id)).toBe(false);

  // The seeded item, and every earlier item still listed, keep their values.
  expect.soft(after).toContainEqual({ id: 1, name: "Apple", qty: 3 });
  const afterById = new Map(after.map((item) => [item.id, item]));
  for (const earlier of before) {
    const now = afterById.get(earlier.id);
    if (now) expect.soft(now, `item ${earlier.id} after adding Bread`).toEqual(earlier);
  }
});

test("a large quantity (1000) is kept as sent", async ({ request }) => {
  const { status, body } = await addItem(request, { name: "Eggs", qty: 1000 });

  expect(status).toBe(201);
  expect.soft(body.qty).toBe(1000);

  const listed = (await listItems(request, baseUrl)).filter((item) => item.id === body.id);
  expect(listed).toEqual([{ id: body.id, name: "Eggs", qty: 1000 }]);
});

test("the smallest quantity (1) is accepted and stored as 1", async ({ request }) => {
  const { status, body } = await addItem(request, { name: "Salt", qty: 1 });

  expect(status).toBe(201);
  expect.soft(body.qty).toBe(1);

  const listed = (await listItems(request, baseUrl)).filter((item) => item.id === body.id);
  expect(listed).toEqual([{ id: body.id, name: "Salt", qty: 1 }]);
});

test("items added with different quantities each keep their own quantity", async ({ request }) => {
  const quantities = [1, 2, 7, 1000];
  const ids = new Map<number, number>();

  for (const qty of quantities) {
    const { status, body } = await addItem(request, { name: `Item${qty}`, qty });
    expect(status, `POST Item${qty}`).toBe(201);
    expect.soft(body.qty, `POST Item${qty} answered qty`).toBe(qty);
    ids.set(qty, body.id);
  }
  expect(ids.size).toBe(quantities.length);

  const after = await listItems(request, baseUrl);
  const listed = quantities.map((qty) => after.find((item) => item.id === ids.get(qty)));
  expect(listed).toEqual(quantities.map((qty) => ({ id: ids.get(qty), name: `Item${qty}`, qty })));
});
