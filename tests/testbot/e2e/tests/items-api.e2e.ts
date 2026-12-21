import { test, expect } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName } from "../support/shopping-list";

// POST /api/items must store, return and list the quantity it is given.
test.describe("POST /api/items keeps the given quantity", () => {
  const created: string[] = [];

  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, created.splice(0));
  });

  test("answers 201 with the item carrying qty 2", async ({ request }) => {
    const name = uniqueName("Milk");
    created.push(name);
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 2 } });

    expect(response.status()).toBe(201);
    expect(await response.json()).toEqual({ id: expect.any(Number), name, qty: 2 });
  });

  test("lists the item created with qty 12 with qty 12", async ({ request }) => {
    const name = uniqueName("Eggs");
    created.push(name);
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 12 } });
    expect(response.status()).toBe(201);
    const { id } = await response.json();

    const listResponse = await request.get(`${appUrl()}/api/items`);
    expect(listResponse.status()).toBe(200);
    const matches = ((await listResponse.json()) as { id: number }[]).filter((item) => item.id === id);
    expect(matches).toEqual([{ id, name, qty: 12 }]);
  });

  test("accepts the lowest quantity, 1, and stores it as 1", async ({ request }) => {
    const name = uniqueName("Bread");
    created.push(name);
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 1 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect.soft(body).toEqual({ id: expect.any(Number), name, qty: 1 });

    const listed = (await listItems(request)).filter((item) => item.id === body.id);
    expect(listed).toEqual([{ id: body.id, name, qty: 1 }]);
  });

  test("stores a large quantity, 1000, as given", async ({ request }) => {
    const name = uniqueName("Rice");
    created.push(name);
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 1000 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect.soft(body).toEqual({ id: expect.any(Number), name, qty: 1000 });

    const listed = (await listItems(request)).filter((item) => item.id === body.id);
    expect(listed).toEqual([{ id: body.id, name, qty: 1000 }]);
  });
});
