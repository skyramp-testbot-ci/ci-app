import { test, expect, type APIRequestContext } from "@playwright/test";
import { apiUrl, deleteItems, type Item } from "../support/shopping-list";

// Ids of the items each test creates, removed when it ends, passed or failed.
let created: number[] = [];

test.afterEach(async ({ request }) => {
  await deleteItems(request, created);
  created = [];
});

async function listItems(request: APIRequestContext): Promise<Item[]> {
  const response = await request.get(`${apiUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return response.json();
}

test.describe("POST /api/items", () => {
  test("answers 201 with the created item carrying the sent quantity 2", async ({ request }) => {
    const response = await request.post(`${apiUrl()}/api/items`, { data: { name: "Milk", qty: 2 } });
    const body = await response.json();
    if (typeof body?.id === "number") created.push(body.id);

    expect(response.status()).toBe(201);
    expect(typeof body.id).toBe("number");
    expect(body.name).toBe("Milk");
    expect(body.qty).toBe(2);
  });

  test("stores each item with the quantity sent, as the list reads back", async ({ request }) => {
    const milk = await (await request.post(`${apiUrl()}/api/items`, { data: { name: "Milk", qty: 2 } })).json();
    if (typeof milk?.id === "number") created.push(milk.id);
    const eggs = await (await request.post(`${apiUrl()}/api/items`, { data: { name: "Eggs", qty: 7 } })).json();
    if (typeof eggs?.id === "number") created.push(eggs.id);
    expect(typeof milk.id).toBe("number");
    expect(typeof eggs.id).toBe("number");

    const items = await listItems(request);
    const milkEntries = items.filter((item) => item.id === milk.id);
    const eggsEntries = items.filter((item) => item.id === eggs.id);
    expect.soft(milkEntries).toEqual([{ id: milk.id, name: "Milk", qty: 2 }]);
    expect.soft(eggsEntries).toEqual([{ id: eggs.id, name: "Eggs", qty: 7 }]);
  });

  test("accepts the smallest quantity, 1, and stores it as 1", async ({ request }) => {
    const response = await request.post(`${apiUrl()}/api/items`, { data: { name: "Bread", qty: 1 } });
    const body = await response.json();
    if (typeof body?.id === "number") created.push(body.id);

    expect(response.status()).toBe(201);
    expect(body.name).toBe("Bread");
    expect(body.qty).toBe(1);
    const items = await listItems(request);
    expect(items.filter((item) => item.id === body.id)).toEqual([{ id: body.id, name: "Bread", qty: 1 }]);
  });

  test("keeps quantity 5 in the response and the list rather than storing 1", async ({ request }) => {
    const response = await request.post(`${apiUrl()}/api/items`, { data: { name: "Rice", qty: 5 } });
    const body = await response.json();
    if (typeof body?.id === "number") created.push(body.id);

    expect(response.status()).toBe(201);
    expect.soft(body.qty).toBe(5);
    const items = await listItems(request);
    expect.soft(items.filter((item) => item.id === body.id)).toEqual([{ id: body.id, name: "Rice", qty: 5 }]);
  });
});

test.describe("DELETE /api/items/{id}", () => {
  test("removes an item just added, and a second delete of it is 404", async ({ request }) => {
    const added = await (await request.post(`${apiUrl()}/api/items`, { data: { name: "Tea", qty: 2 } })).json();
    expect(typeof added.id).toBe("number");
    created.push(added.id);

    const first = await request.delete(`${apiUrl()}/api/items/${added.id}`);
    expect(first.status()).toBe(204);
    const items = await listItems(request);
    expect(items.filter((item) => item.id === added.id)).toHaveLength(0);

    const second = await request.delete(`${apiUrl()}/api/items/${added.id}`);
    expect(second.status()).toBe(404);
    expect(await second.json()).toEqual({ error: "not found" });
  });
});
