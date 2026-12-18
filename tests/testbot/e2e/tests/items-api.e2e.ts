// POST /api/items keeps the qty it is sent: in its 201 answer and in what GET /api/items lists afterwards.
import { test, expect, type APIRequestContext } from "@playwright/test";
import { deleteItems, requireUrl, type Item } from "../support/items";

const baseUrl = requireUrl("SKYRAMP_TEST_BASE_URL");

let created: number[] = [];

test.afterEach(async ({ request }) => {
  await deleteItems(request, baseUrl, created);
  created = [];
});

async function addItem(request: APIRequestContext, data: { name: string; qty: number }) {
  const response = await request.post(`${baseUrl}/api/items`, { data });
  const body = await response.json();
  if (typeof body?.id === "number") created.push(body.id);
  return { status: response.status(), body };
}

async function listedItem(request: APIRequestContext, id: number) {
  const response = await request.get(`${baseUrl}/api/items`);
  expect(response.status()).toBe(200);
  const items: Item[] = await response.json();
  expect(Array.isArray(items)).toBe(true);
  return items.find((item) => item.id === id);
}

test("a valid POST with qty 2 answers 201 with qty 2, and the list then shows qty 2", async ({ request }) => {
  const { status, body } = await addItem(request, { name: "Milk", qty: 2 });
  expect.soft(status).toBe(201);
  expect.soft(typeof body.id).toBe("number");
  expect.soft(body.name).toBe("Milk");
  expect.soft(body.qty).toBe(2);

  expect(await listedItem(request, body.id)).toEqual({ id: body.id, name: "Milk", qty: 2 });
});

test("an item added with qty 5 is listed by GET /api/items with qty 5", async ({ request }) => {
  const { status, body } = await addItem(request, { name: "Bread", qty: 5 });
  expect(status).toBe(201);
  expect(typeof body.id).toBe("number");

  expect(await listedItem(request, body.id)).toEqual({ id: body.id, name: "Bread", qty: 5 });
});

test("qty at its lower limit 1 is accepted and stored as 1", async ({ request }) => {
  const { status, body } = await addItem(request, { name: "Egg", qty: 1 });
  expect.soft(status).toBe(201);
  expect.soft(body.qty).toBe(1);

  expect(await listedItem(request, body.id)).toEqual({ id: body.id, name: "Egg", qty: 1 });
});

test("a large qty of 1000 is kept as sent, not reset", async ({ request }) => {
  const { status, body } = await addItem(request, { name: "Rice", qty: 1000 });
  expect.soft(status).toBe(201);
  expect.soft(body.qty).toBe(1000);

  expect(await listedItem(request, body.id)).toEqual({ id: body.id, name: "Rice", qty: 1000 });
});
