import { expect, test, type APIRequestContext } from "@playwright/test";
import { TEST_ITEM_MARKER, deleteItemsNamed, listItems, serviceUrl, uniqueName } from "../support/shopping-list-api";

// POST /api/items must keep the submitted qty: in the answer, and in what GET /api/items lists.

const created: string[] = [];

test.afterEach(async ({ request }) => {
  await deleteItemsNamed(request, created.splice(0));
});

async function create(request: APIRequestContext, plain: string, qty: number) {
  const name = uniqueName(plain);
  created.push(name);
  const response = await request.post(`${serviceUrl("SKYRAMP_TEST_BASE_URL")}/api/items`, {
    headers: { "Content-Type": "application/json" },
    data: { name, qty },
  });
  return { name, response };
}

test("a created item is answered with the submitted qty 2 and qty 7", async ({ request }) => {
  const milk = await create(request, "Milk", 2);
  expect(milk.response.status()).toBe(201);
  const milkBody = await milk.response.json();
  expect(Number.isInteger(milkBody.id)).toBe(true);
  expect(milkBody.name).toBe(milk.name);
  expect(milkBody.qty).toBe(2);

  const eggs = await create(request, "Eggs", 7);
  expect(eggs.response.status()).toBe(201);
  const eggsBody = await eggs.response.json();
  expect(Number.isInteger(eggsBody.id)).toBe(true);
  expect(eggsBody.name).toBe(eggs.name);
  expect(eggsBody.qty).toBe(7);
});

test("the list gains exactly the created item with qty 2 and keeps its other entries", async ({ request }) => {
  const before = await listItems(request);
  const milk = await create(request, "Milk", 2);
  expect(milk.response.status()).toBe(201);
  const { id } = await milk.response.json();

  const after = await listItems(request);
  expect(after.filter((item) => item.id === id)).toEqual([{ id, name: milk.name, qty: 2 }]);
  // Entries not made by these tests (which may come and go in parallel runs) are unchanged.
  for (const old of before.filter((item) => !item.name.includes(TEST_ITEM_MARKER))) {
    expect(after).toContainEqual(old);
  }
});

test("items created with qty 2 and qty 7 are answered and listed with that qty", async ({ request }) => {
  for (const [plain, qty] of [["Milk", 2], ["Eggs", 7]] as const) {
    const made = await create(request, plain, qty);
    expect(made.response.status()).toBe(201);
    const body = await made.response.json();
    expect(body.qty).toBe(qty);
    const listed = (await listItems(request)).find((item) => item.id === body.id);
    expect(listed).toEqual({ id: body.id, name: made.name, qty });
  }
});

test("qty 1, the lower limit, is accepted and stored as 1", async ({ request }) => {
  const bread = await create(request, "Bread", 1);
  expect(bread.response.status()).toBe(201);
  const body = await bread.response.json();
  expect(body.name).toBe(bread.name);
  expect(body.qty).toBe(1);
  expect((await listItems(request)).filter((item) => item.id === body.id)).toEqual([
    { id: body.id, name: bread.name, qty: 1 },
  ]);
});

test("a large qty of 1000 is answered and listed as 1000", async ({ request }) => {
  const rice = await create(request, "Rice", 1000);
  expect(rice.response.status()).toBe(201);
  const body = await rice.response.json();
  expect(body.qty).toBe(1000);
  expect((await listItems(request)).filter((item) => item.id === body.id)).toEqual([
    { id: body.id, name: rice.name, qty: 1000 },
  ]);
});
