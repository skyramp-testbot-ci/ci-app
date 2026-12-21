// POST /api/items and GET /api/items: an added item keeps the name and quantity it was sent with.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { appUrl, deleteItems, listItems, type Item } from "../support/shopping-list";

let created: number[] = [];

test.afterEach(async ({ request }) => {
  await deleteItems(request, created);
  created = [];
});

async function postItem(request: APIRequestContext, data: Record<string, unknown>) {
  const response = await request.post(`${appUrl()}/api/items`, { data });
  const body = await response.json();
  if (typeof body?.id === "number") created.push(body.id);
  return { status: response.status(), body };
}

test("POST /api/items answers 201 with the created item and the quantity sent", async ({ request }) => {
  const { status, body } = await postItem(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(typeof body.id).toBe("number");
  expect(body).toEqual({ id: body.id, name: "Milk", qty: 2 });
});

test("GET /api/items lists items added with qty 2 and 7 with those quantities", async ({ request }) => {
  const bread = await postItem(request, { name: "Bread", qty: 2 });
  const eggs = await postItem(request, { name: "Eggs", qty: 7 });
  expect(bread.status).toBe(201);
  expect(eggs.status).toBe(201);

  const items = await listItems(request);
  const byId = (id: number) => items.find((item: Item) => item.id === id);
  expect.soft(byId(bread.body.id)).toEqual({ id: bread.body.id, name: "Bread", qty: 2 });
  expect.soft(byId(eggs.body.id)).toEqual({ id: eggs.body.id, name: "Eggs", qty: 7 });
  expect(byId(1)).toEqual({ id: 1, name: "Apple", qty: 3 });
});

test("POST /api/items with qty 1 stores and returns qty 1", async ({ request }) => {
  const { status, body } = await postItem(request, { name: "Salt", qty: 1 });
  expect(status).toBe(201);
  expect(body).toEqual({ id: body.id, name: "Salt", qty: 1 });

  const items = await listItems(request);
  expect(items.find((item: Item) => item.id === body.id)).toEqual({ id: body.id, name: "Salt", qty: 1 });
});

test("POST /api/items saves the trimmed name under a new id", async ({ request }) => {
  const existingIds = (await listItems(request)).map((item: Item) => item.id);

  const milk = await postItem(request, { name: "  Milk  ", qty: 2 });
  expect(milk.status).toBe(201);
  expect(milk.body.name).toBe("Milk");
  expect(existingIds).not.toContain(milk.body.id);

  const tea = await postItem(request, { name: "Tea", qty: 3 });
  expect(tea.status).toBe(201);
  expect(tea.body.name).toBe("Tea");
  expect([...existingIds, milk.body.id]).not.toContain(tea.body.id);

  const items = await listItems(request);
  expect(items.filter((item: Item) => item.id === milk.body.id).map((item: Item) => item.name)).toEqual(["Milk"]);
  expect(items.filter((item: Item) => item.id === tea.body.id).map((item: Item) => item.name)).toEqual(["Tea"]);
});

test("POST /api/items keeps quantities 2 and 7 in its answer and in the list", async ({ request }) => {
  for (const [name, qty] of [["Milk", 2], ["Eggs", 7]] as const) {
    await test.step(`${name} with qty ${qty}`, async () => {
      const { status, body } = await postItem(request, { name, qty });
      expect.soft(status).toBe(201);
      expect.soft(body).toEqual({ id: body.id, name, qty });
      const items = await listItems(request);
      expect.soft(items.find((item: Item) => item.id === body.id)).toEqual({ id: body.id, name, qty });
    });
  }
});
