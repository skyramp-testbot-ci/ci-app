// The items API keeps the quantity it is sent: in the answer to POST /api/items and in the list read afterwards.
import { randomUUID } from "node:crypto";
import { test, expect, type APIRequestContext } from "@playwright/test";

type Item = { id: number; name: string; qty: number };

const baseUrl = process.env.SKYRAMP_TEST_BASE_URL;
if (!baseUrl) throw new Error("SKYRAMP_TEST_BASE_URL is not set: give it the address of the running app");
const itemsUrl = new URL("/api/items", baseUrl).href;

// The list is shared by every test and kept in memory, so each test names its own items and deletes them.
const uniqueName = () => `Milk-api-${randomUUID()}`;
let createdIds: number[] = [];

async function addItem(request: APIRequestContext, name: string, qty: number): Promise<Item> {
  const response = await request.post(itemsUrl, { data: { name, qty } });
  expect(response.status()).toBe(201);
  const item: Item = await response.json();
  createdIds.push(item.id);
  return item;
}

async function listedWithId(request: APIRequestContext, id: number): Promise<Item[]> {
  const response = await request.get(itemsUrl);
  expect(response.status()).toBe(200);
  const items: Item[] = await response.json();
  return items.filter((item) => item.id === id);
}

test.afterEach(async ({ request }) => {
  const ids = createdIds;
  createdIds = [];
  for (const id of ids) await request.delete(`${itemsUrl}/${id}`);
});

test("adding an item answers 201 with the name and quantity sent", async ({ request }) => {
  const name = uniqueName();
  const item = await addItem(request, name, 2);
  expect(Number.isInteger(item.id)).toBe(true);
  expect(item.name).toBe(name);
  expect(item.qty).toBe(2);
});

test("an added item is listed with the quantity sent", async ({ request }) => {
  const name = uniqueName();
  const { id } = await addItem(request, name, 7);
  expect(await listedWithId(request, id)).toEqual([{ id, name, qty: 7 }]);
});

test("a quantity of 1, the lowest allowed, is accepted and listed as 1", async ({ request }) => {
  const name = uniqueName();
  const item = await addItem(request, name, 1);
  expect(item.name).toBe(name);
  expect(item.qty).toBe(1);
  expect(await listedWithId(request, item.id)).toEqual([{ id: item.id, name, qty: 1 }]);
});

test("two added items each keep their own quantity", async ({ request }) => {
  const [firstName, secondName] = [uniqueName(), uniqueName()];
  const first = await addItem(request, firstName, 5);
  const second = await addItem(request, secondName, 12);
  expect(second.id).not.toBe(first.id);
  expect.soft(await listedWithId(request, first.id)).toEqual([{ id: first.id, name: firstName, qty: 5 }]);
  expect.soft(await listedWithId(request, second.id)).toEqual([{ id: second.id, name: secondName, qty: 12 }]);
});
