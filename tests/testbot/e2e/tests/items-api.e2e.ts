import { test, expect, type APIRequestContext } from "@playwright/test";
import { deleteItemsNamed, requiredUrl, uniqueName, type Item } from "../support/shopping-list";

// POST /api/items with a name and a whole-number qty of at least 1 adds one item carrying that name and qty.
const apiUrl = requiredUrl("SKYRAMP_TEST_BASE_URL");

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, apiUrl, created.splice(0));
});

async function postItem(request: APIRequestContext, name: string, qty: number) {
  created.push(name);
  return request.post(`${apiUrl}/api/items`, { data: { name, qty } });
}

async function entriesWithId(request: APIRequestContext, id: number): Promise<Item[]> {
  const list = await request.get(`${apiUrl}/api/items`);
  expect(list.status()).toBe(200);
  return ((await list.json()) as Item[]).filter((item) => item.id === id);
}

test("a valid POST with qty 2 answers 201 with the created item carrying qty 2", async ({ request }) => {
  const name = uniqueName("Milk");
  const response = await postItem(request, name, 2);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(typeof body.id).toBe("number");
  expect(body.name).toBe(name);
  expect(body.qty).toBe(2);
});

test("an item posted with qty 2 keeps qty 2 when the list is read back", async ({ request }) => {
  const name = uniqueName("Milk");
  const response = await postItem(request, name, 2);
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  expect(await entriesWithId(request, id)).toEqual([{ id, name, qty: 2 }]);
});

test("a larger qty of 5 is stored as sent, not reset to a constant", async ({ request }) => {
  const name = uniqueName("Eggs");
  const response = await postItem(request, name, 5);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(5);
  expect(await entriesWithId(request, body.id)).toEqual([{ id: body.id, name, qty: 5 }]);
});

test("the lowest allowed qty of 1 is accepted and stored as 1", async ({ request }) => {
  const name = uniqueName("Bread");
  const response = await postItem(request, name, 1);
  expect(response.status()).toBe(201);
  const body = await response.json();
  expect(body.qty).toBe(1);
  expect(await entriesWithId(request, body.id)).toEqual([{ id: body.id, name, qty: 1 }]);
});
