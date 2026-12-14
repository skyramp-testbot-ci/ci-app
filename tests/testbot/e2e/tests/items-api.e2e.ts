// POST /api/items stores the name and qty it is sent, and GET /api/items lists them.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { appUrl, deleteItem, listItems, type Item } from "../support/shopping-list";

test.describe("POST /api/items stores the qty it is sent", () => {
  const created: number[] = [];

  test.afterEach(async ({ request }) => {
    while (created.length) await deleteItem(request, created.pop()!);
  });

  async function addItem(request: APIRequestContext, data: { name: string; qty: number }): Promise<Item> {
    const response = await request.post(`${appUrl()}/api/items`, { data });
    expect(response.status()).toBe(201);
    const body = (await response.json()) as Item;
    expect(Number.isInteger(body.id)).toBe(true);
    created.push(body.id);
    return body;
  }

  async function storedItem(request: APIRequestContext, id: number): Promise<Item | undefined> {
    return (await listItems(request)).find((item) => item.id === id);
  }

  test("an item with qty 2 is stored and listed with qty 2", async ({ request }) => {
    const body = await addItem(request, { name: "Milk", qty: 2 });
    expect.soft(body.name).toBe("Milk");
    expect.soft(body.qty).toBe(2);
    expect(await storedItem(request, body.id)).toEqual({ id: body.id, name: "Milk", qty: 2 });
  });

  test("the lowest allowed qty, 1, is stored as 1", async ({ request }) => {
    const body = await addItem(request, { name: "Bread", qty: 1 });
    expect.soft(body.name).toBe("Bread");
    expect.soft(body.qty).toBe(1);
    expect(await storedItem(request, body.id)).toEqual({ id: body.id, name: "Bread", qty: 1 });
  });

  test("a large whole qty, 1000, is stored as sent", async ({ request }) => {
    const body = await addItem(request, { name: "Rice", qty: 1000 });
    expect.soft(body.name).toBe("Rice");
    expect.soft(body.qty).toBe(1000);
    expect(await storedItem(request, body.id)).toEqual({ id: body.id, name: "Rice", qty: 1000 });
  });

  test("the name is stored trimmed of surrounding spaces, with its qty", async ({ request }) => {
    const body = await addItem(request, { name: "  Eggs  ", qty: 3 });
    expect.soft(body.name).toBe("Eggs");
    expect.soft(body.qty).toBe(3);
    expect(await storedItem(request, body.id)).toEqual({ id: body.id, name: "Eggs", qty: 3 });
  });

  test("an item with qty 5 is listed with qty 5, and DELETE removes only it", async ({ request }) => {
    const body = await addItem(request, { name: "Juice", qty: 5 });
    expect.soft(body.name).toBe("Juice");
    expect.soft(body.qty).toBe(5);
    expect.soft(await storedItem(request, body.id)).toEqual({ id: body.id, name: "Juice", qty: 5 });

    const removed = await request.delete(`${appUrl()}/api/items/${body.id}`);
    expect(removed.status()).toBe(204);
    created.splice(created.indexOf(body.id), 1);

    const after = await listItems(request);
    expect(after.find((item) => item.id === body.id)).toBeUndefined();
    expect(after.find((item) => item.id === 1)).toEqual({ id: 1, name: "Apple", qty: 3 });
  });
});
