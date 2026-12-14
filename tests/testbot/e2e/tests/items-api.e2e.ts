// POST /api/items keeps the qty the caller sends; GET /api/items reads it back.
import { expect, test, type APIRequestContext } from "@playwright/test";
import { appUrl, deleteItemsNamed, listItems, uniqueName, type Item } from "../support/items-api";

// Items other tests made (named by uniqueName) may come and go while this file runs.
const madeByATest = (item: Item) => /-\d{13}-[a-z0-9]{1,6}$/.test(item.name);

let made: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, made);
  made = [];
});

async function postItem(request: APIRequestContext, name: string, qty: number) {
  made.push(name);
  const res = await request.post(`${appUrl()}/api/items`, {
    data: { name, qty },
    headers: { "Content-Type": "application/json" },
  });
  return { status: res.status(), body: (await res.json()) as Item };
}

test("a valid POST answers 201 with the created item carrying the qty sent", async ({ request }) => {
  const before = await listItems(request);
  const name = uniqueName("Milk");
  const { status, body } = await postItem(request, name, 2);

  expect(status).toBe(201);
  expect(typeof body.id).toBe("number");
  expect(before.map((i) => i.id)).not.toContain(body.id);
  expect(body.name).toBe(name);
  expect(body.qty).toBe(2);
});

test("the item created with qty 2 is listed with qty 2 and existing items are unchanged", async ({ request }) => {
  const before = await listItems(request);
  const name = uniqueName("Milk");
  const { status, body } = await postItem(request, name, 2);
  expect(status).toBe(201);

  const res = await request.get(`${appUrl()}/api/items`);
  expect(res.status()).toBe(200);
  const after = (await res.json()) as Item[];

  const created = after.filter((i) => i.id === body.id);
  expect(created).toEqual([{ id: body.id, name, qty: 2 }]);
  for (const item of before.filter((i) => !madeByATest(i))) {
    expect(after).toContainEqual(item);
  }
});

test("qty 1, the lower limit, is accepted and stored as 1", async ({ request }) => {
  const name = uniqueName("Bread");
  const { status, body } = await postItem(request, name, 1);
  expect(status).toBe(201);
  expect(body.name).toBe(name);
  expect(body.qty).toBe(1);

  const stored = (await listItems(request)).filter((i) => i.id === body.id);
  expect(stored).toEqual([{ id: body.id, name, qty: 1 }]);
});

test("a large qty of 1000 is answered and stored as sent", async ({ request }) => {
  const name = uniqueName("Rice");
  const { status, body } = await postItem(request, name, 1000);
  expect(status).toBe(201);
  expect(body.name).toBe(name);
  expect(body.qty).toBe(1000);

  const stored = (await listItems(request)).filter((i) => i.id === body.id);
  expect(stored).toEqual([{ id: body.id, name, qty: 1000 }]);
});

test("the qty sent on create is not replaced: qty 5 is answered and stored as 5", async ({ request }) => {
  const name = uniqueName("Cheese");
  const { status, body } = await postItem(request, name, 5);
  expect(status).toBe(201);
  expect.soft(body.qty).toBe(5);

  const stored = (await listItems(request)).find((i) => i.id === body.id);
  expect(stored?.qty).toBe(5);
});
