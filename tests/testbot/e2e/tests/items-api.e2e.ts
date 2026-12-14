import { test, expect, type APIRequestContext } from "@playwright/test";
import { apiUrl, listItems, type Item } from "../support/items";

// POST /api/items must keep the qty it is sent, in its answer and in what GET /api/items lists afterwards.

let created: number[] = [];

async function post(request: APIRequestContext, body: { name: string; qty: number }) {
  const response = await request.post(`${apiUrl()}/api/items`, { data: body });
  const json = await response.json();
  if (typeof json?.id === "number") created.push(json.id);
  return { status: response.status(), body: json as Item };
}

test.afterEach(async ({ request }) => {
  for (const id of created) await request.delete(`${apiUrl()}/api/items/${id}`);
  created = [];
});

test("POST answers 201 with the new item holding the name and qty sent", async ({ request }) => {
  const { status, body } = await post(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(typeof body.id).toBe("number");
  expect(body.name).toBe("Milk");
  expect(body.qty).toBe(2);
});

test("an item added by POST is listed by GET with the qty sent", async ({ request }) => {
  const { status, body } = await post(request, { name: "Bread", qty: 4 });
  expect(status).toBe(201);
  const listed = (await listItems(request)).filter((i) => i.id === body.id);
  expect(listed).toEqual([{ id: body.id, name: "Bread", qty: 4 }]);
});

test("qty at the lower limit 1 and a large qty 1000 are both kept as sent", async ({ request }) => {
  const eggs = await post(request, { name: "Eggs", qty: 1 });
  const rice = await post(request, { name: "Rice", qty: 1000 });
  expect.soft(eggs.status).toBe(201);
  expect.soft(eggs.body.qty).toBe(1);
  expect.soft(rice.status).toBe(201);
  expect.soft(rice.body.qty).toBe(1000);
  const items = await listItems(request);
  expect.soft(items.filter((i) => i.id === eggs.body.id)).toEqual([{ id: eggs.body.id, name: "Eggs", qty: 1 }]);
  expect.soft(items.filter((i) => i.id === rice.body.id)).toEqual([{ id: rice.body.id, name: "Rice", qty: 1000 }]);
});

test("a POST with qty 2 answers qty 2 and the listed item keeps qty 2", async ({ request }) => {
  const { status, body } = await post(request, { name: "Milk", qty: 2 });
  expect.soft(status).toBe(201);
  expect.soft(body.qty).toBe(2);
  const listed = (await listItems(request)).find((i) => i.id === body.id);
  expect(listed?.qty).toBe(2);
});
