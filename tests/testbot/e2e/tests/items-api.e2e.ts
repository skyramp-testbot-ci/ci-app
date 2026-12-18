import { test, expect, type APIRequestContext } from "@playwright/test";
import { apiBaseUrl, deleteItemsNamed, listItems, uniqueName, type Item } from "../support/shopping-list";

// POST /api/items must keep the qty the caller sent, and GET /api/items must list it with that qty.
test.describe("POST /api/items keeps the qty that was sent", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    for (const name of made.splice(0)) await deleteItemsNamed(request, name);
  });

  async function addAndReadBack(request: APIRequestContext, base: string, qty: number) {
    const name = uniqueName(base);
    made.push(name);
    const response = await request.post(`${apiBaseUrl()}/api/items`, { data: { name, qty } });
    const body = (await response.json()) as Item;
    const listed = (await listItems(request)).find((i) => i.id === body.id);
    return { name, response, body, listed };
  }

  test("adding Milk with qty 2 returns and lists qty 2", async ({ request }) => {
    const { name, response, body, listed } = await addAndReadBack(request, "Milk", 2);
    expect(response.status()).toBe(201);
    expect(typeof body.id).toBe("number");
    expect.soft(body.name).toBe(name);
    expect.soft(body.qty).toBe(2);
    expect(listed).toEqual({ id: body.id, name, qty: 2 });
  });

  test("adding Bread with the lowest qty, 1, returns and lists qty 1", async ({ request }) => {
    const { name, response, body, listed } = await addAndReadBack(request, "Bread", 1);
    expect(response.status()).toBe(201);
    expect.soft(body.qty).toBe(1);
    expect(listed).toEqual({ id: body.id, name, qty: 1 });
  });

  test("adding Eggs with a large qty, 1000, returns and lists exactly 1000", async ({ request }) => {
    const { name, response, body, listed } = await addAndReadBack(request, "Eggs", 1000);
    expect(response.status()).toBe(201);
    expect.soft(body.qty).toBe(1000);
    expect(listed).toEqual({ id: body.id, name, qty: 1000 });
  });

  test("adding Rice with qty 7 is not reset to qty 1", async ({ request }) => {
    const { name, response, body, listed } = await addAndReadBack(request, "Rice", 7);
    expect(response.status()).toBe(201);
    expect.soft(body.qty).toBe(7);
    expect(listed).toEqual({ id: body.id, name, qty: 7 });
  });
});
