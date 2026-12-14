// POST /api/items must keep the whole-number qty it was sent (README: `qty` is a whole number of at least 1).
import { test, expect } from "@playwright/test";
import { apiUrl, deleteItems, listItems, type Item } from "../support/shopping-list";

let created: number[] = [];

test.afterEach(async ({ request }) => {
  await deleteItems(request, created);
  created = [];
});

async function post(request: import("@playwright/test").APIRequestContext, data: { name: string; qty: number }) {
  const response = await request.post(`${apiUrl()}/api/items`, { data });
  const body = await response.json();
  if (typeof body?.id === "number") created.push(body.id);
  return { status: response.status(), body };
}

test("a valid POST with qty 2 answers 201 with the created item carrying qty 2", async ({ request }) => {
  const { status, body } = await post(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(Number.isInteger(body.id)).toBe(true);
  expect(body.name).toBe("Milk");
  expect(body.qty).toBe(2);
});

test("an item posted with qty 2 is listed with qty 2, and the other items are unchanged", async ({ request }) => {
  const before = await listItems(request);
  const { status, body } = await post(request, { name: "Milk", qty: 2 });
  expect(status).toBe(201);
  expect(body.qty).toBe(2);
  const after = await listItems(request);
  const mine = after.filter((i) => i.id === body.id);
  expect(mine).toEqual([{ id: body.id, name: "Milk", qty: 2 }]);
  // Items that were there before are still there, unchanged (others may be added or removed by parallel tests).
  for (const item of before) {
    const now = after.find((i) => i.id === item.id);
    if (now) expect(now).toEqual(item);
  }
  expect(before.some((i) => i.id === body.id)).toBe(false);
});

test("qty at the lower limit 1 is accepted and stored as 1", async ({ request }) => {
  const { status, body } = await post(request, { name: "Bread", qty: 1 });
  expect(status).toBe(201);
  expect(body.qty).toBe(1);
  const stored = (await listItems(request)).find((i) => i.id === body.id);
  expect(stored).toEqual({ id: body.id, name: "Bread", qty: 1 });
});

test("a large whole qty of 1000 is stored as sent", async ({ request }) => {
  const { status, body } = await post(request, { name: "Rice", qty: 1000 });
  expect(status).toBe(201);
  expect(body.qty).toBe(1000);
  const stored = (await listItems(request)).find((i) => i.id === body.id);
  expect(stored).toEqual({ id: body.id, name: "Rice", qty: 1000 });
});

test("items posted with qty 2, 5 and 1000 each keep their own qty", async ({ request }) => {
  const sent = [
    { name: "A2", qty: 2 },
    { name: "A5", qty: 5 },
    { name: "A1000", qty: 1000 },
  ];
  const answers: Item[] = [];
  for (const data of sent) {
    const { status, body } = await post(request, data);
    expect.soft(status, `POST ${data.name}`).toBe(201);
    expect.soft(body.qty, `POST ${data.name} qty`).toBe(data.qty);
    answers.push(body);
  }
  const listed = await listItems(request);
  const mine = answers.map((a) => listed.find((i) => i.id === a.id));
  expect(mine).toEqual(sent.map((s, n) => ({ id: answers[n].id, ...s })));
  expect(mine.reduce((sum, i) => sum + (i?.qty ?? 0), 0)).toBe(1007);
});
