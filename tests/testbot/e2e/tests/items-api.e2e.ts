import { expect, test } from "../support/fixtures";

test("adding an item answers with the name and quantity sent", async ({ api, uniqueName }) => {
  // Two quantities, so that no fixed one can pass.
  for (const [product, qty] of [["Milk", 2], ["Juice", 7]] as const) {
    const name = uniqueName(product);
    const response = await api.add(name, qty);
    expect(response.status()).toBe(201);
    const item = await response.json();
    expect(item.id).toEqual(expect.any(Number));
    expect(item.name).toBe(name);
    expect.soft(item.qty, `quantity of the item added with ${qty}`).toBe(qty);
  }
});

test("a quantity of 1, the smallest allowed, is accepted and saved", async ({ api, uniqueName }) => {
  const name = uniqueName("Bread");
  const response = await api.add(name, 1);
  expect(response.status()).toBe(201);
  const added = await response.json();
  expect(added).toMatchObject({ name, qty: 1 });

  const listed = (await api.list()).filter((item) => item.id === added.id);
  expect(listed).toEqual([{ id: added.id, name, qty: 1 }]);
});

test("the list holds an added item once, with the name and quantity sent", async ({ api, uniqueName }) => {
  const name = uniqueName("Eggs");
  const response = await api.add(name, 6);
  expect(response.status()).toBe(201);
  const { id } = await response.json();

  const listed = (await api.list()).filter((item) => item.id === id);
  expect(listed).toHaveLength(1);
  expect(listed[0].name).toBe(name);
  expect(listed[0].qty).toBe(6);
});

test("an added item keeps its quantity from the answer to the list", async ({ api, uniqueName }) => {
  const name = uniqueName("Rice");
  const response = await api.add(name, 3);
  expect(response.status()).toBe(201);
  const added = await response.json();
  expect.soft(added.qty, "quantity in the answer").toBe(3);

  const listed = (await api.list()).find((item) => item.id === added.id);
  expect(listed?.qty, "quantity in the list").toBe(3);
});
