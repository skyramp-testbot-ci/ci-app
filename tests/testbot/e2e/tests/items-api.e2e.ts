// POST /api/items keeps the quantity the caller sends, and GET /api/items lists it with that quantity.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName } from "../support/items-api";

test.describe("POST /api/items keeps the quantity sent", () => {
  let created: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, created);
    created = [];
  });

  async function post(request: APIRequestContext, name: string, qty: number) {
    created.push(name);
    return request.post(`${appUrl()}/api/items`, {
      headers: { "Content-Type": "application/json" },
      data: JSON.stringify({ name, qty }),
    });
  }

  test("Milk with qty 2 is answered with 201, a numeric id, name Milk and qty 2", async ({ request }) => {
    const name = uniqueName("Milk");
    const response = await post(request, name, 2);
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(Number.isInteger(body.id)).toBe(true);
    expect(body.name).toBe(name);
    expect(body.qty).toBe(2);
  });

  test("Milk added with qty 2 is listed by GET /api/items with qty 2", async ({ request }) => {
    const name = uniqueName("Milk");
    const response = await post(request, name, 2);
    expect(response.status()).toBe(201);
    const { id } = await response.json();
    const listed = await request.get(`${appUrl()}/api/items`);
    expect(listed.status()).toBe(200);
    const entry = (await listed.json()).find((item: { id: number }) => item.id === id);
    expect(entry).toEqual({ id, name, qty: 2 });
  });

  test("a large qty of 1000 is stored and listed as 1000", async ({ request }) => {
    const name = uniqueName("Rice");
    const response = await post(request, name, 1000);
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(1000);
    const entry = (await listItems(request)).find((item) => item.id === body.id);
    expect(entry).toEqual({ id: body.id, name, qty: 1000 });
  });

  test("the lowest qty, 1, is stored and listed as 1", async ({ request }) => {
    const name = uniqueName("Egg");
    const response = await post(request, name, 1);
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(1);
    const entry = (await listItems(request)).find((item) => item.id === body.id);
    expect(entry).toEqual({ id: body.id, name, qty: 1 });
  });

  test("items posted with qty 2, 5 and 1000 are each answered and listed with the qty sent", async ({ request }) => {
    const sent: { id: number; name: string; qty: number }[] = [];
    for (const qty of [2, 5, 1000]) {
      const name = uniqueName(`Item${qty}`);
      const response = await post(request, name, qty);
      expect.soft(response.status(), `status for qty ${qty}`).toBe(201);
      const body = await response.json();
      expect.soft(body.qty, `qty answered for qty ${qty}`).toBe(qty);
      sent.push({ id: body.id, name, qty });
    }
    const listed = await listItems(request);
    expect(sent).toHaveLength(3);
    for (const item of sent) {
      expect.soft(listed.find((i) => i.id === item.id), `listed entry for qty ${item.qty}`).toEqual(item);
    }
  });
});
