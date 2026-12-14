import { test, expect } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName, type Item } from "../support/items-api";

const VALIDATION_ERROR = "name is required and qty must be a whole number of at least 1";

test.describe("POST /api/items", () => {
  const made: string[] = [];
  test.afterEach(async ({ request }) => {
    await deleteItemsNamed(request, made.splice(0));
  });

  test("stores and returns the quantity sent, and the list reads it back", async ({ request }) => {
    const name = uniqueName("Milk");
    made.push(name);
    const before = await listItems(request);

    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 2 } });
    expect(response.status()).toBe(201);
    const body: Item = await response.json();
    expect(body.name).toBe(name);
    expect(Number.isInteger(body.id)).toBe(true);
    expect(before.map((i) => i.id)).not.toContain(body.id);
    expect(body.qty).toBe(2);

    const listed = (await listItems(request)).filter((i) => i.id === body.id);
    expect(listed).toEqual([{ id: body.id, name, qty: 2 }]);
  });

  test("a later GET returns the saved quantity once and leaves the seeded item unchanged", async ({ request }) => {
    const name = uniqueName("Eggs");
    made.push(name);
    const before = await listItems(request);

    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 12 } });
    expect(response.status()).toBe(201);
    const { id } = (await response.json()) as Item;

    const after = await listItems(request);
    expect(after.filter((i) => i.id === id)).toEqual([{ id, name, qty: 12 }]);
    expect(after).toContainEqual({ id: 1, name: "Apple", qty: 3 });
    expect(before).not.toContainEqual(expect.objectContaining({ id }));
  });

  test("accepts qty 1, the lowest allowed, and stores 1", async ({ request }) => {
    const name = uniqueName("Bread");
    made.push(name);

    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 1 } });
    expect(response.status()).toBe(201);
    const body: Item = await response.json();
    expect(body).toEqual({ id: body.id, name, qty: 1 });
    expect((await listItems(request)).filter((i) => i.id === body.id)).toEqual([{ id: body.id, name, qty: 1 }]);
  });

  test("stores a large quantity as sent", async ({ request }) => {
    const name = uniqueName("Rice");
    made.push(name);

    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 1000 } });
    expect(response.status()).toBe(201);
    const body: Item = await response.json();
    expect(body.name).toBe(name);
    expect(body.qty).toBe(1000);
    expect((await listItems(request)).filter((i) => i.id === body.id)).toEqual([{ id: body.id, name, qty: 1000 }]);
  });

  test("refuses a qty below 1, not whole, a string, or missing, and stores nothing", async ({ request }) => {
    const name = uniqueName("X");
    made.push(name);
    const bodies: Record<string, unknown>[] = [
      { name, qty: 0 },
      { name, qty: -1 },
      { name, qty: 2.5 },
      { name, qty: "2" },
      { name },
    ];
    for (const data of bodies) {
      await test.step(`POST ${JSON.stringify(data)}`, async () => {
        const response = await request.post(`${appUrl()}/api/items`, { data });
        expect.soft(response.status()).toBe(400);
        expect.soft(await response.json()).toEqual({ error: VALIDATION_ERROR });
        expect.soft((await listItems(request)).filter((i) => i.name === name)).toEqual([]);
      });
    }
  });

  test("refuses a missing or blank name and stores nothing", async ({ request }) => {
    for (const data of [{ qty: 2 }, { name: "   ", qty: 2 }]) {
      await test.step(`POST ${JSON.stringify(data)}`, async () => {
        const response = await request.post(`${appUrl()}/api/items`, { data });
        expect.soft(response.status()).toBe(400);
        expect.soft(await response.json()).toEqual({ error: VALIDATION_ERROR });
      });
    }
    // Neither request may leave an item without a name in the list.
    expect((await listItems(request)).filter((i) => typeof i.name !== "string" || i.name.trim() === "")).toEqual([]);
  });
});
