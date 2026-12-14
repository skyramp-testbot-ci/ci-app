import { test, expect } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName, type Item } from "../support/shopping-list-api";

// Every item a test here creates carries a name unique to the run; afterEach removes them.
const created: string[] = [];

function named(prefix: string): string {
  const name = uniqueName(prefix);
  created.push(name);
  return name;
}

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

test.describe("POST /api/items", () => {
  test("returns the created item with the quantity sent (2 and 5)", async ({ request }) => {
    for (const qty of [2, 5]) {
      const name = named("Milk");
      const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty } });
      expect(response.status()).toBe(201);
      const body = await response.json();
      expect(body.name).toBe(name);
      expect(typeof body.id).toBe("number");
      expect(body.qty, `qty returned for a POST with qty ${qty}`).toBe(qty);
    }
  });

  test("stores the quantity sent, as GET /api/items lists it", async ({ request }) => {
    const name = named("Milk");
    const item = await (await request.post(`${appUrl()}/api/items`, { data: { name, qty: 2 } })).json();
    const response = await request.get(`${appUrl()}/api/items`);
    expect(response.status()).toBe(200);
    const listed = ((await response.json()) as Item[]).find((i) => i.id === item.id);
    expect(listed, `item ${item.id} in GET /api/items`).toBeDefined();
    expect(listed?.name).toBe(name);
    expect(listed?.qty).toBe(2);
  });

  test("accepts the smallest quantity, 1, and stores it as 1", async ({ request }) => {
    const name = named("Bread");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 1 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(1);
    const listed = (await listItems(request)).find((i) => i.id === body.id);
    expect(listed?.name).toBe(name);
    expect(listed?.qty).toBe(1);
  });

  test("stores a large whole quantity as sent, 1000", async ({ request }) => {
    const name = named("Rice");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 1000 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(1000);
    const listed = (await listItems(request)).find((i) => i.id === body.id);
    expect(listed?.name).toBe(name);
    expect(listed?.qty).toBe(1000);
  });

  test("keeps qty 2: answers 201 with qty 2 and lists the item with qty 2", async ({ request }) => {
    const name = named("Milk");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 2 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(2);
    const listed = (await listItems(request)).find((i) => i.id === body.id);
    expect(listed?.qty).toBe(2);
  });
});

test.describe("DELETE /api/items/{id}", () => {
  test("removes an item POST /api/items created, then answers 404", async ({ request }) => {
    const name = named("Del");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 4 } });
    expect(response.status()).toBe(201);
    const { id } = await response.json();

    const first = await request.delete(`${appUrl()}/api/items/${id}`);
    expect(first.status()).toBe(204);
    expect((await listItems(request)).some((i) => i.id === id)).toBe(false);

    const second = await request.delete(`${appUrl()}/api/items/${id}`);
    expect(second.status()).toBe(404);
    expect(await second.json()).toEqual({ error: "not found" });
  });
});
