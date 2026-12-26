import { expect } from "@skyramp/skyramp";
import { getItems, postItem, test, type Item } from "../support/shopping-list-items";

test.describe("items API", () => {
  test("adding an item answers with the quantity that was sent", async ({ request, newItemName }) => {
    const name = newItemName("Milk");
    const before: Item[] = await (await getItems(request)).json();

    const response = await postItem(request, { name, qty: 2 });

    expect(response.status()).toBe(201);
    const item: Item = await response.json();
    expect(item.name).toBe(name);
    expect(Number.isInteger(item.id), `id ${item.id} is an integer`).toBe(true);
    expect(before.map(({ id }) => id)).not.toContain(item.id);
    expect(item.qty).toBe(2);
  });

  test("an item can be added with the smallest quantity, 1", async ({ request, newItemName }) => {
    const name = newItemName("Salt");

    const response = await postItem(request, { name, qty: 1 });

    expect(response.status()).toBe(201);
    const item: Item = await response.json();
    expect(item.qty).toBe(1);
    const items: Item[] = await (await getItems(request)).json();
    expect(items.filter(({ id }) => id === item.id)).toEqual([{ id: item.id, name, qty: 1 }]);
  });

  test("an added item is listed with its name and quantity, and the item before it is unchanged", async ({
    request,
    newItemName,
  }) => {
    const name = newItemName("Eggs");
    const before: Item[] = await (await getItems(request)).json();
    const apple = before.find(({ id }) => id === 1);
    expect(apple?.name).toBe("Apple");

    const { id: addedId }: Item = await (await postItem(request, { name, qty: 12 })).json();

    const response = await getItems(request);
    expect(response.status()).toBe(200);
    const after: Item[] = await response.json();
    expect(after.find(({ id }) => id === 1)).toEqual(apple);
    expect(after.filter(({ id }) => id === addedId)).toEqual([{ id: addedId, name, qty: 12 }]);
  });

  test("two items added one after the other each keep their own quantity", async ({ request, newItemName }) => {
    const riceName = newItemName("Rice");
    const beansName = newItemName("Beans");

    const riceResponse = await postItem(request, { name: riceName, qty: 3 });
    const beansResponse = await postItem(request, { name: beansName, qty: 7 });

    expect(riceResponse.status()).toBe(201);
    expect(beansResponse.status()).toBe(201);
    const rice: Item = await riceResponse.json();
    const beans: Item = await beansResponse.json();
    const items: Item[] = await (await getItems(request)).json();
    expect.soft(rice.qty).toBe(3);
    expect.soft(beans.qty).toBe(7);
    expect.soft(items.filter(({ id }) => id === rice.id)).toEqual([{ id: rice.id, name: riceName, qty: 3 }]);
    expect.soft(items.filter(({ id }) => id === beans.id)).toEqual([{ id: beans.id, name: beansName, qty: 7 }]);
  });
});
