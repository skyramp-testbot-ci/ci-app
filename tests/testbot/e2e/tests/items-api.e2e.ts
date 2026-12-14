// POST /api/items: an item is added with the name and qty sent, and GET /api/items lists it with that qty.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { apiUrl, listItems, sumQty, uniqueName, type Item } from "../support/shopping-list-api";

const created: number[] = [];

async function addItem(request: APIRequestContext, name: string, qty: number) {
  const response = await request.post(`${apiUrl()}/api/items`, {
    headers: { "Content-Type": "application/json" },
    data: { name, qty },
  });
  const body = (await response.json()) as Item;
  if (typeof body.id === "number") created.push(body.id);
  return { status: response.status(), body };
}

test.afterEach(async ({ request }) => {
  for (const id of created.splice(0)) await request.delete(`${apiUrl()}/api/items/${id}`);
});

test.describe("POST /api/items", () => {
  test("answers 201 with the created item carrying the requested name and qty", async ({ request }) => {
    const name = uniqueName("Milk");
    const { status, body } = await addItem(request, name, 2);

    expect(status).toBe(201);
    expect(typeof body.id).toBe("number");
    expect(body.name).toBe(name);
    expect(body.qty).toBe(2);
  });

  test("stores the requested qty: a later GET lists the item with it", async ({ request }) => {
    const name = uniqueName("Bread");
    const before = await listItems(request);
    expect(before.filter((item) => item.name === name)).toEqual([]);
    const { status, body } = await addItem(request, name, 5);
    expect(status).toBe(201);
    const after = await listItems(request);

    // Other tests may add items meanwhile, so the list's growth is checked on this test's own item:
    // exactly one entry with its name, holding qty 5 (so the list's qty sum grew by 5 for it).
    const mine = after.filter((item) => item.name === name);
    expect(mine).toEqual([{ id: body.id, name, qty: 5 }]);
    expect(sumQty(mine) - sumQty(before.filter((item) => item.name === name))).toBe(5);
  });

  test("accepts qty 1, the lower limit, and stores it as 1", async ({ request }) => {
    const name = uniqueName("Salt");
    const { status, body } = await addItem(request, name, 1);

    expect(status).toBe(201);
    expect(body.qty).toBe(1);
    const stored = (await listItems(request)).find((item) => item.id === body.id);
    expect(stored).toEqual({ id: body.id, name, qty: 1 });
  });

  test("stores a large whole-number qty unchanged", async ({ request }) => {
    const name = uniqueName("Rice");
    const { status, body } = await addItem(request, name, 1000);

    expect(status).toBe(201);
    expect(body.qty).toBe(1000);
    const stored = (await listItems(request)).find((item) => item.id === body.id);
    expect(stored).toEqual({ id: body.id, name, qty: 1000 });
  });
});
