import { test, expect, type APIRequestContext } from "@playwright/test";
import { apiBaseUrl } from "../support/app-env";

type Item = { id: number; name: string; qty: number };

// Ids of the items each test adds, removed when it ends, passed or failed.
let created: number[] = [];

test.afterEach(async ({ request }) => {
  for (const id of created) await request.delete(`${apiBaseUrl()}/api/items/${id}`);
  created = [];
});

async function addItem(request: APIRequestContext, body: { name: string; qty: number }) {
  const response = await request.post(`${apiBaseUrl()}/api/items`, { data: body });
  const item = (await response.json()) as Item;
  if (response.status() === 201 && typeof item.id === "number") created.push(item.id);
  return { status: response.status(), item };
}

async function listItems(request: APIRequestContext) {
  const response = await request.get(`${apiBaseUrl()}/api/items`);
  expect(response.status()).toBe(200);
  return (await response.json()) as Item[];
}

test("adding Milk with qty 2 answers 201 with the new item carrying qty 2", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(typeof item.id).toBe("number");
  expect(item).toEqual({ id: item.id, name: "Milk", qty: 2 });
});

test("an added Milk with qty 2 is listed with qty 2 and Apple keeps qty 3", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Milk", qty: 2 });
  expect.soft(status).toBe(201);
  expect.soft(item).toEqual({ id: item.id, name: "Milk", qty: 2 });

  const items = await listItems(request);
  const listed = items.filter((entry) => entry.id === item.id);
  expect.soft(listed).toEqual([{ id: item.id, name: "Milk", qty: 2 }]);
  expect.soft(items.filter((entry) => entry.id === 1)).toEqual([{ id: 1, name: "Apple", qty: 3 }]);
});

test("qty at the lower limit 1 is accepted and stored as 1", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Bread", qty: 1 });
  expect.soft(status).toBe(201);
  expect.soft(item).toEqual({ id: item.id, name: "Bread", qty: 1 });

  const listed = (await listItems(request)).filter((entry) => entry.id === item.id);
  expect.soft(listed).toEqual([{ id: item.id, name: "Bread", qty: 1 }]);
});

test("a large qty of 1000 is stored as sent", async ({ request }) => {
  const { status, item } = await addItem(request, { name: "Rice", qty: 1000 });
  expect.soft(status).toBe(201);
  expect.soft(item).toEqual({ id: item.id, name: "Rice", qty: 1000 });

  const listed = (await listItems(request)).filter((entry) => entry.id === item.id);
  expect.soft(listed).toEqual([{ id: item.id, name: "Rice", qty: 1000 }]);
});
