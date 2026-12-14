import { test, expect, type APIRequestContext } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName } from "../support/items-api";

// POST /api/items: "name is required and qty is a whole number of at least 1. The item is stored with the name and
// quantity sent." Other tests may add items at the same time, so each test checks only the items it made, by name.

const made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made.splice(0));
});

async function postAndReadBack(request: APIRequestContext, name: string, qty: number) {
  made.push(name);
  const response = await request.post(`${appUrl()}/api/items`, { data: { name, qty } });
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(Number.isInteger(body.id)).toBe(true);
  expect(body.name).toBe(name);
  expect.soft(body.qty).toBe(qty);
  const stored = (await listItems(request)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name, qty });
}

test("stores and returns a quantity of 2 as sent", async ({ request }) => {
  await postAndReadBack(request, uniqueName("Milk"), 2);
});

test("accepts the lowest quantity, 1, and stores it as 1", async ({ request }) => {
  await postAndReadBack(request, uniqueName("Bread"), 1);
});

test("stores a large quantity, 1000, exactly as sent", async ({ request }) => {
  await postAndReadBack(request, uniqueName("Eggs"), 1000);
});

test("refuses a quantity of 0, -1, 1.5, \"2\" or none, and stores nothing", async ({ request }) => {
  const name = uniqueName("X");
  made.push(name);
  const bodies = [{ name, qty: 0 }, { name, qty: -1 }, { name, qty: 1.5 }, { name, qty: "2" }, { name }];
  for (const data of bodies) {
    await test.step(`POST ${JSON.stringify(data)}`, async () => {
      const response = await request.post(`${appUrl()}/api/items`, { data });
      expect.soft(response.status()).toBe(400);
      expect.soft((await response.json()).error).toContain("qty must be a whole number of at least 1");
    });
  }
  expect((await listItems(request)).filter((item) => item.name === name)).toEqual([]);
});

test("refuses a missing, empty or blank name, and stores nothing", async ({ request }) => {
  const bodies = [{ qty: 2 }, { name: "", qty: 2 }, { name: "   ", qty: 2 }];
  for (const data of bodies) {
    await test.step(`POST ${JSON.stringify(data)}`, async () => {
      const response = await request.post(`${appUrl()}/api/items`, { data });
      expect.soft(response.status()).toBe(400);
      expect.soft((await response.json()).error).toContain("name is required");
    });
  }
  // A refused blank name could only be stored with an empty or blank name.
  expect((await listItems(request)).filter((item) => item.name.trim() === "")).toEqual([]);
});

test("adds one item with a new id for each of two identical posts", async ({ request }) => {
  const name = uniqueName("Milk");
  made.push(name);
  const first = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 3 } });
  const second = await request.post(`${appUrl()}/api/items`, { data: { name, qty: 3 } });
  expect(first.status()).toBe(201);
  expect(second.status()).toBe(201);
  const a = await first.json();
  const b = await second.json();
  expect(a.id).not.toBe(b.id);
  expect.soft(a.qty).toBe(3);
  expect.soft(b.qty).toBe(3);
  const stored = (await listItems(request)).filter((item) => item.name === name);
  expect(stored).toHaveLength(2);
  expect(stored).toEqual(
    expect.arrayContaining([
      { id: a.id, name, qty: 3 },
      { id: b.id, name, qty: 3 },
    ]),
  );
});
