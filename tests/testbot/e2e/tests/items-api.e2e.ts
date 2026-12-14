import { test, expect } from "@playwright/test";
import { apiUrl, deleteItems, listItems } from "../support/items-api";

let created: number[] = [];

async function postItem(request: import("@playwright/test").APIRequestContext, data: object) {
  const response = await request.post(`${apiUrl()}/api/items`, { data });
  const body = await response.json();
  if (response.status() === 201 && typeof body.id === "number") created.push(body.id);
  return { status: response.status(), body };
}

test.afterEach(async ({ request }) => {
  await deleteItems(request, created);
  created = [];
});

test("POST /api/items answers 201 with the created item carrying the qty sent", async ({ request }) => {
  const { status, body } = await postItem(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(Number.isInteger(body.id)).toBe(true);
  expect(body.name).toBe("Milk");
  expect(body.qty).toBe(2);
});

test("an item added with qty 2 is listed by GET /api/items with qty 2", async ({ request }) => {
  const { status, body } = await postItem(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect.soft(body.qty).toBe(2);
  const stored = (await listItems(request)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name: "Milk", qty: 2 });
});

test("qty at the lower limit 1 is accepted and stored as 1", async ({ request }) => {
  const { status, body } = await postItem(request, { name: "Salt", qty: 1 });
  expect(status).toBe(201);
  expect(body.qty).toBe(1);
  const stored = (await listItems(request)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name: "Salt", qty: 1 });
});

test("a large whole-number qty of 1000 is stored as sent", async ({ request }) => {
  const { status, body } = await postItem(request, { name: "Rice", qty: 1000 });
  expect(status).toBe(201);
  expect.soft(body.qty).toBe(1000);
  const stored = (await listItems(request)).find((item) => item.id === body.id);
  expect(stored).toEqual({ id: body.id, name: "Rice", qty: 1000 });
});

test("the created item keeps the trimmed name and gets a new id above every earlier one", async ({ request }) => {
  const maxId = Math.max(0, ...(await listItems(request)).map((item) => item.id));
  const first = await postItem(request, { name: "  Bread  ", qty: 1 });
  expect(first.status).toBe(201);
  expect(first.body.name).toBe("Bread");
  expect(first.body.id).toBeGreaterThan(maxId);
  const second = await postItem(request, { name: "  Bread  ", qty: 1 });
  expect(second.status).toBe(201);
  expect(second.body.id).toBeGreaterThan(first.body.id);
  const stored = (await listItems(request)).find((item) => item.id === first.body.id);
  expect(stored?.name).toBe("Bread");
});
