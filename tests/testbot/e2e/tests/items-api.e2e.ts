import { test, expect } from "@playwright/test";
import { deleteItemsNamed, listItems, requiredUrl, uniqueName } from "../support/shopping-list-api";

const apiUrl = requiredUrl("SKYRAMP_TEST_BASE_URL");

test.describe("POST /api/items stores the quantity sent", () => {
  const made: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, apiUrl, made.splice(0));
  });

  test("a valid POST with qty 2 answers 201 with the item and qty 2", async ({ request }) => {
    const name = uniqueName("Milk");
    made.push(name);
    const response = await request.post(`${apiUrl}/api/items`, { data: { name, qty: 2 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(typeof body.id).toBe("number");
    expect(body.name).toBe(name);
    expect(body.qty).toBe(2);
  });

  test("an item posted with qty 7 is listed by GET /api/items with qty 7", async ({ request }) => {
    const name = uniqueName("Eggs");
    made.push(name);
    const response = await request.post(`${apiUrl}/api/items`, { data: { name, qty: 7 } });
    expect(response.status()).toBe(201);
    const { id } = await response.json();
    expect(typeof id).toBe("number");

    const matches = (await listItems(request, apiUrl)).filter((item) => item.id === id);
    expect(matches).toEqual([{ id, name, qty: 7 }]);
  });

  test("the lowest qty, 1, is accepted and stored as 1", async ({ request }) => {
    const name = uniqueName("Bread");
    made.push(name);
    const response = await request.post(`${apiUrl}/api/items`, { data: { name, qty: 1 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(1);

    const matches = (await listItems(request, apiUrl)).filter((item) => item.id === body.id);
    expect(matches).toEqual([{ id: body.id, name, qty: 1 }]);
  });

  test("a large whole qty, 1000, is answered and stored as 1000", async ({ request }) => {
    const name = uniqueName("Rice");
    made.push(name);
    const response = await request.post(`${apiUrl}/api/items`, { data: { name, qty: 1000 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(1000);

    const matches = (await listItems(request, apiUrl)).filter((item) => item.id === body.id);
    expect(matches).toEqual([{ id: body.id, name, qty: 1000 }]);
  });
});
