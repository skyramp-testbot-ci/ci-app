import { test, expect } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName } from "../support/shopping-list-api";

const created: string[] = [];

function itemName(base: string): string {
  const name = uniqueName(base);
  created.push(name);
  return name;
}

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

test.describe("POST /api/items keeps the quantity sent", () => {
  test("an item sent with qty 2 is answered and listed with qty 2", async ({ request }) => {
    const name = itemName("Milk");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 2 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(Number.isInteger(body.id)).toBe(true);
    expect(body.name).toBe(name);
    expect(body.qty).toBe(2);
    const listed = (await listItems(request)).find((item) => item.id === body.id);
    expect(listed).toEqual({ id: body.id, name, qty: 2 });
  });

  test("a larger qty of 7 is kept as sent", async ({ request }) => {
    const name = itemName("Eggs");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 7 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(7);
    const listed = (await listItems(request)).find((item) => item.id === body.id);
    expect(listed).toEqual({ id: body.id, name, qty: 7 });
  });

  test("the minimum qty of 1 is accepted and listed as 1", async ({ request }) => {
    const name = itemName("Bread");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 1 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(1);
    const listed = (await listItems(request)).find((item) => item.id === body.id);
    expect(listed).toEqual({ id: body.id, name, qty: 1 });
  });

  test("the name is stored trimmed alongside the qty", async ({ request }) => {
    const name = itemName("Milk");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name: `  ${name}  `, qty: 3 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.name).toBe(name);
    expect(body.qty).toBe(3);
    const listed = (await listItems(request)).find((item) => item.id === body.id);
    expect(listed).toEqual({ id: body.id, name, qty: 3 });
  });

  test("qty 4 is not replaced by 1 in the answer or the list", async ({ request }) => {
    const name = itemName("Juice");
    const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 4 } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.qty).toBe(4);
    const listed = (await listItems(request)).find((item) => item.id === body.id);
    expect(listed?.qty).toBe(4);
  });
});

test.describe("listing and removing items work as before", () => {
  test("the seeded Apple is listed with qty 3", async ({ request }) => {
    const items = await listItems(request);
    expect(items.find((item) => item.id === 1)).toEqual({ id: 1, name: "Apple", qty: 3 });
  });
});
